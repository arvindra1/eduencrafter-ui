"use client";

import { useCallback, useEffect, useState } from "react";
import { CreditCard, FileText, Plus, Receipt, RotateCcw, Tag, Trash2 } from "lucide-react";
import { paymentApi, type Coupon, type Invoice, type Order } from "@/lib/services-api";
import { fmtINR, roleCaps } from "@/lib/roles";
import { useSession } from "../session";
import {
  Badge,
  Button,
  Card,
  Empty,
  Field,
  fmtDateTime,
  inputCls,
  Loading,
  Modal,
  Notice,
  PageHeader,
  Select,
  Stats,
  Tabs,
  Toolbar,
  type TabDef,
} from "../kit";

const statusTone = (s: Order["status"]) =>
  s === "paid" ? "green" : s === "failed" || s === "cancelled" ? "red" : s === "refunded" ? "accent" : "muted";

export function PaymentsPage() {
  const { session } = useSession();
  const caps = roleCaps(session);
  const tabs: TabDef[] = [
    { key: "my", label: "My Orders", icon: Receipt },
    ...(caps.canManagePayments ? [{ key: "all", label: "All Orders", icon: CreditCard }] : []),
    ...(caps.canManagePayments ? [{ key: "coupons", label: "Coupons", icon: Tag }] : []),
  ];
  const [tab, setTab] = useState("my");
  const [notice, setNotice] = useState<{ kind: "success" | "error"; text: string } | null>(null);
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const notify = useCallback((kind: "success" | "error", text: string) => setNotice({ kind, text }), []);

  async function openInvoice(orderId: string) {
    try {
      setInvoice(await paymentApi.getInvoice(orderId));
    } catch (e) {
      setNotice({ kind: "error", text: (e as Error).message });
    }
  }

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        icon={CreditCard}
        title="Payments"
        sub={caps.canManagePayments ? "Track orders, invoices, Razorpay refunds, and discount coupons" : "View your course purchases and downloadable invoices"}
      />
      {notice && <Notice kind={notice.kind} onClose={() => setNotice(null)}>{notice.text}</Notice>}
      <Tabs id="payments" tabs={tabs} value={tab} onChange={setTab} />

      {tab === "my" && <OrdersTab mode="my" onInvoice={openInvoice} onNotify={notify} />}
      {tab === "all" && caps.canManagePayments && <OrdersTab mode="all" onInvoice={openInvoice} onNotify={notify} />}
      {tab === "coupons" && caps.canManagePayments && <CouponsTab onNotify={notify} />}

      <Modal open={!!invoice} onClose={() => setInvoice(null)} title={`Invoice ${invoice?.invoiceNumber || invoice?.orderId || ""}`} footer={<Button onClick={() => window.print()}>Print Invoice</Button>}>
        {invoice && (
          <div className="space-y-4 text-sm">
            <div className="flex justify-between">
              <div>
                <div className="font-display text-lg font-extrabold">EduEncrafters</div>
                <div className="text-xs text-muted">Delhi NCR, India · partnerships@eduencrafters.com</div>
              </div>
              <Badge tone={invoice.status === "paid" ? "green" : "muted"}>{invoice.status}</Badge>
            </div>
            <div className="rounded-2xl border border-line p-4 space-y-1">
              <div><span className="text-muted">Buyer:</span> <b>{invoice.buyerName || invoice.buyerId}</b> ({invoice.buyerEmail || "—"})</div>
              <div><span className="text-muted">Course:</span> <b>{invoice.courseTitle}</b></div>
              <div><span className="text-muted">Payment ID:</span> <code>{invoice.paymentId || "—"}</code></div>
              <div><span className="text-muted">Order ID:</span> <code>{invoice.razorpayOrderId}</code></div>
              <div><span className="text-muted">Issued:</span> {fmtDateTime(invoice.issuedAt)}</div>
            </div>
            <div className="space-y-1.5 border-t border-line pt-3">
              <div className="flex justify-between"><span className="text-muted">Base price</span><span>{fmtINR(invoice.baseAmountPaise, invoice.currency)}</span></div>
              {invoice.discountPaise > 0 && (
                <div className="flex justify-between text-emerald-600 dark:text-emerald-400"><span>Discount ({invoice.couponCode})</span><span>−{fmtINR(invoice.discountPaise, invoice.currency)}</span></div>
              )}
              <div className="flex justify-between border-t border-line pt-2 font-display text-lg font-extrabold"><span>Total</span><span>{fmtINR(invoice.totalPaise, invoice.currency)}</span></div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

function OrdersTab({
  mode,
  onInvoice,
  onNotify,
}: {
  mode: "my" | "all";
  onInvoice: (id: string) => void;
  onNotify: (k: "success" | "error", t: string) => void;
}) {
  const [items, setItems] = useState<Order[]>([]);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [refundTarget, setRefundTarget] = useState<Order | null>(null);
  const [refundReason, setRefundReason] = useState("");
  const [refundAmt, setRefundAmt] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = mode === "my" ? await paymentApi.myOrders({ status: status || undefined, limit: 100 }) : await paymentApi.listOrders({ status: status || undefined, limit: 100 });
      setItems(r.items ?? []);
    } catch (e) {
      onNotify("error", (e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [mode, status, onNotify]);

  useEffect(() => {
    load();
  }, [load]);

  const paidTotal = items.filter((o) => o.status === "paid").reduce((s, o) => s + o.amountPaise, 0);

  return (
    <>
      <Stats
        items={[
          { label: "Orders", value: items.length, icon: Receipt },
          { label: "Paid", value: items.filter((o) => o.status === "paid").length, icon: CreditCard },
          { label: "Paid Volume", value: fmtINR(paidTotal), icon: FileText },
        ]}
      />
      <Toolbar>
        <Select
          value={status}
          onChange={setStatus}
          label="Status"
          options={[
            { value: "", label: "All statuses" },
            { value: "created", label: "Created" },
            { value: "paid", label: "Paid" },
            { value: "failed", label: "Failed" },
            { value: "refunded", label: "Refunded" },
          ]}
        />
      </Toolbar>

      {loading ? (
        <Loading />
      ) : !items.length ? (
        <Empty icon={Receipt} title="No orders found" sub="Purchases made through course checkout will appear here." />
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead>
              <tr className="border-b border-line bg-surface-2/50 text-left text-xs font-semibold uppercase tracking-wider text-muted">
                <th className="px-5 py-3">Course</th>
                {mode === "all" && <th className="px-5 py-3">Buyer</th>}
                <th className="px-5 py-3">Amount</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Date</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((o) => (
                <tr key={o.id} className="border-b border-line last:border-0 hover:bg-surface-2/30">
                  <td className="px-5 py-3">
                    <div className="font-semibold">{o.courseTitle}</div>
                    <div className="text-xs text-muted"><code>{o.razorpayOrderId}</code> {o.mock && <Badge tone="accent">mock</Badge>}</div>
                  </td>
                  {mode === "all" && <td className="px-5 py-3 text-xs">{o.userName || o.userId}<div className="text-muted">{o.userEmail}</div></td>}
                  <td className="px-5 py-3 font-semibold">{fmtINR(o.amountPaise, o.currency)}{o.couponCode && <div className="text-xs font-normal text-emerald-600">{o.couponCode}</div>}</td>
                  <td className="px-5 py-3"><Badge tone={statusTone(o.status)}>{o.status}</Badge></td>
                  <td className="px-5 py-3 text-xs text-muted">{fmtDateTime(o.paidAt || o.createdAt)}</td>
                  <td className="px-5 py-3 text-right">
                    <div className="inline-flex gap-1.5">
                      <Button size="sm" variant="secondary" icon={FileText} onClick={() => onInvoice(o.id)}>Invoice</Button>
                      {mode === "all" && o.status === "paid" && o.razorpayPaymentId && (
                        <Button size="sm" variant="ghost" icon={RotateCcw} onClick={() => { setRefundTarget(o); setRefundAmt(String(o.amountPaise / 100)); }}>Refund</Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      <Modal
        open={!!refundTarget}
        onClose={() => setRefundTarget(null)}
        title="Issue Razorpay Refund"
        sub={refundTarget?.courseTitle}
        footer={
          <>
            <Button variant="secondary" onClick={() => setRefundTarget(null)}>Cancel</Button>
            <Button
              variant="danger"
              onClick={async () => {
                if (!refundTarget) return;
                try {
                  await paymentApi.refundOrder(refundTarget.id, {
                    amountPaise: Math.round(Number(refundAmt) * 100),
                    reason: refundReason,
                  });
                  setRefundTarget(null);
                  setRefundReason("");
                  onNotify("success", "Refund processed.");
                  load();
                } catch (e) {
                  onNotify("error", (e as Error).message);
                }
              }}
            >
              Confirm Refund
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Refund Amount (INR)"><input className={inputCls} type="number" value={refundAmt} onChange={(e) => setRefundAmt(e.target.value)} /></Field>
          <Field label="Reason"><input className={inputCls} value={refundReason} onChange={(e) => setRefundReason(e.target.value)} placeholder="Customer requested cancellation" /></Field>
        </div>
      </Modal>
    </>
  );
}

function CouponsTab({ onNotify }: { onNotify: (k: "success" | "error", t: string) => void }) {
  const [items, setItems] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ code: "", description: "", discountType: "percent" as "percent" | "flat", value: 10, minOrderINR: 0, maxDiscountINR: 0, usageLimit: 100 });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await paymentApi.listCoupons();
      setItems(r.items ?? []);
    } catch (e) {
      onNotify("error", (e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [onNotify]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-5">
      <Card className="p-5">
        <div className="mb-3 font-display text-base font-bold">Create Coupon</div>
        <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <input className={inputCls} placeholder="CODE (e.g. SAVE25)" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} />
          <select className={inputCls} value={form.discountType} onChange={(e) => setForm({ ...form, discountType: e.target.value as "percent" | "flat" })}>
            <option value="percent">Percent (%)</option>
            <option value="flat">Flat (INR)</option>
          </select>
          <input className={inputCls} type="number" placeholder="Value" value={form.value} onChange={(e) => setForm({ ...form, value: Number(e.target.value) })} />
          <input className={inputCls} type="number" placeholder="Min INR" value={form.minOrderINR} onChange={(e) => setForm({ ...form, minOrderINR: Number(e.target.value) })} />
          <input className={inputCls} type="number" placeholder="Usage limit" value={form.usageLimit} onChange={(e) => setForm({ ...form, usageLimit: Number(e.target.value) })} />
          <Button
            icon={Plus}
            onClick={async () => {
              if (!form.code.trim()) return;
              try {
                await paymentApi.createCoupon({
                  code: form.code,
                  description: form.description,
                  discountType: form.discountType,
                  value: form.discountType === "flat" ? form.value * 100 : form.value,
                  minOrderPaise: form.minOrderINR * 100,
                  maxDiscountPaise: form.maxDiscountINR * 100,
                  usageLimit: form.usageLimit,
                });
                setForm({ ...form, code: "", description: "" });
                onNotify("success", "Coupon created.");
                load();
              } catch (e) {
                onNotify("error", (e as Error).message);
              }
            }}
          >
            Add
          </Button>
        </div>
      </Card>

      {loading ? (
        <Loading />
      ) : !items.length ? (
        <Empty icon={Tag} title="No coupons yet" />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((c) => (
            <Card key={c.id} className="flex items-start justify-between p-4">
              <div>
                <div className="flex items-center gap-2">
                  <code className="font-display text-base font-extrabold text-brand">{c.code}</code>
                  <Badge tone={c.active ? "green" : "muted"}>{c.active ? "Active" : "Inactive"}</Badge>
                </div>
                <div className="mt-1 text-xs text-muted">
                  {c.discountType === "percent" ? `${c.value}% off` : `${fmtINR(c.value)} off`} · Used {c.usedCount}{c.usageLimit ? `/${c.usageLimit}` : ""}
                </div>
              </div>
              <Button size="sm" variant="ghost" icon={Trash2} onClick={async () => { await paymentApi.deleteCoupon(c.id); load(); }} />
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
