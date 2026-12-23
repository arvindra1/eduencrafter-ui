"use client";

import { useState } from "react";
import { CheckCircle2, CreditCard, ShieldCheck, Tag } from "lucide-react";
import { paymentApi, type Course, type Order } from "@/lib/services-api";
import { fmtINR } from "@/lib/roles";
import { Button, Card, Field, inputCls, Modal, Notice } from "../kit";

declare global {
  interface Window {
    Razorpay?: new (opts: Record<string, unknown>) => { open: () => void };
  }
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window === "undefined") return resolve(false);
    if (window.Razorpay) return resolve(true);
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

export function RazorpayCheckoutModal({
  course,
  userEmail,
  userName,
  onClose,
  onSuccess,
}: {
  course: Course | null;
  userEmail?: string;
  userName?: string;
  onClose: () => void;
  onSuccess: (order: Order) => void;
}) {
  const [coupon, setCoupon] = useState("");
  const [preview, setPreview] = useState<{ code: string; baseAmountPaise: number; discountPaise: number; finalAmountPaise: number; currency: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [mockOrder, setMockOrder] = useState<{ orderId: string; amount: number; currency: string } | null>(null);
  const [mockSig, setMockSig] = useState("");
  const [mockPayId, setMockPayId] = useState("pay_mock_001");

  if (!course) return null;
  const effectiveBase = course.isFree ? 0 : course.discountPaise && course.discountPaise < course.pricePaise ? course.discountPaise : course.pricePaise;
  const finalAmount = preview ? preview.finalAmountPaise : effectiveBase;

  async function applyCoupon() {
    if (!course || !coupon.trim()) return;
    setErr("");
    setBusy(true);
    try {
      const p = await paymentApi.previewCoupon(course.id, coupon.trim());
      setPreview(p);
    } catch (e) {
      setPreview(null);
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function checkout() {
    if (!course) return;
    setErr("");
    setBusy(true);
    try {
      const res = await paymentApi.createOrder(course.id, preview?.code || undefined);
      if (!res.requiresCheckout || !res.razorpay) {
        onSuccess(res.order);
        onClose();
        return;
      }
      if (res.razorpay.mock) {
        setMockOrder({ orderId: res.razorpay.orderId, amount: res.razorpay.amount, currency: res.razorpay.currency });
        setBusy(false);
        return;
      }
      const loaded = await loadRazorpayScript();
      if (!loaded || !window.Razorpay) {
        setErr("Razorpay checkout SDK could not be loaded. Check your connection.");
        setBusy(false);
        return;
      }
      const rzp = new window.Razorpay({
        key: res.razorpay.keyId,
        amount: res.razorpay.amount,
        currency: res.razorpay.currency,
        name: "EduEncrafters",
        description: course.title,
        order_id: res.razorpay.orderId,
        prefill: { name: userName, email: userEmail },
        handler: async (resp: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
          try {
            const v = await paymentApi.verifyPayment(resp);
            onSuccess(v.order);
            onClose();
          } catch (e) {
            setErr((e as Error).message);
          }
        },
      });
      rzp.open();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function submitMockVerify() {
    if (!mockOrder) return;
    setErr("");
    setBusy(true);
    try {
      const v = await paymentApi.verifyPayment({
        razorpay_order_id: mockOrder.orderId,
        razorpay_payment_id: mockPayId.trim(),
        razorpay_signature: mockSig.trim(),
      });
      onSuccess(v.order);
      onClose();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open={!!course} onClose={onClose} title={course.isFree ? "Enroll for Free" : "Checkout with Razorpay"} sub={course.title}>
      {err && <Notice kind="error" onClose={() => setErr("")}>{err}</Notice>}

      {!mockOrder ? (
        <div className="space-y-4">
          <Card className="p-4 bg-surface-2/40">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted">Course price</span>
              <span className="font-semibold">{course.isFree ? "Free" : fmtINR(effectiveBase, course.currency)}</span>
            </div>
            {preview && (
              <div className="mt-2 flex items-center justify-between text-sm text-emerald-600 dark:text-emerald-400">
                <span>Coupon ({preview.code})</span>
                <span className="font-semibold">−{fmtINR(preview.discountPaise, preview.currency)}</span>
              </div>
            )}
            <div className="mt-3 flex items-center justify-between border-t border-line pt-3">
              <span className="font-bold">Total payable</span>
              <span className="font-display text-xl font-extrabold text-brand">{finalAmount === 0 ? "Free" : fmtINR(finalAmount, course.currency)}</span>
            </div>
          </Card>

          {!course.isFree && (
            <div className="flex gap-2">
              <input className={inputCls} value={coupon} onChange={(e) => setCoupon(e.target.value.toUpperCase())} placeholder="Coupon code (e.g. WELCOME20)" />
              <Button variant="secondary" icon={Tag} onClick={applyCoupon} loading={busy}>Apply</Button>
            </div>
          )}

          <div className="flex items-center gap-2 text-xs text-muted">
            <ShieldCheck className="size-4 text-emerald-500" />
            Price is verified server-side with HMAC-SHA256 Razorpay signature validation.
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={onClose}>Cancel</Button>
            <Button icon={finalAmount === 0 ? CheckCircle2 : CreditCard} loading={busy} onClick={checkout}>
              {finalAmount === 0 ? "Enroll Now" : `Pay ${fmtINR(finalAmount, course.currency)}`}
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <Notice kind="info">
            Backend is in <b>RAZORPAY_MOCK_MODE</b>. Order <code>{mockOrder.orderId}</code> created for {fmtINR(mockOrder.amount, mockOrder.currency)}. Paste the HMAC-SHA256 signature for <code>{mockOrder.orderId}|{mockPayId}</code> to complete verification.
          </Notice>
          <Field label="Mock Payment ID"><input className={inputCls} value={mockPayId} onChange={(e) => setMockPayId(e.target.value)} /></Field>
          <Field label="HMAC-SHA256 Signature"><input className={inputCls} value={mockSig} onChange={(e) => setMockSig(e.target.value)} placeholder="hex digest" /></Field>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setMockOrder(null)}>Back</Button>
            <Button loading={busy} onClick={submitMockVerify}>Verify & Enroll</Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
