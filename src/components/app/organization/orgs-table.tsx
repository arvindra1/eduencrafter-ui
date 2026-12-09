"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, Eye, Globe2, PauseCircle, PlayCircle, Plus } from "lucide-react";
import { adminApi, type OrgSummary } from "@/lib/admin-api";
import { ApiError } from "@/lib/auth-api";
import { Badge, Button, Confirm, DataTable, Field, inputCls, Modal, Notice, Pagination, RowActions, SearchBox, Select, TempPassword, Toolbar, fmtDate, usePaged, type Column } from "../kit";

type Flash = { kind: "success" | "error"; text: React.ReactNode } | null;

/** Super administrator → Organizations tab: every organization with counts and admins. */
export function OrgsTable({ onChanged }: { onChanged?: () => void }) {
  const router = useRouter();
  const [status, setStatus] = useState("");
  const [type, setType] = useState("");
  const list = usePaged((p) => adminApi.listOrgs({ ...p, status, type }), { sort: "-created", deps: [status, type] });
  const [flash, setFlash] = useState<Flash>(null);
  const [creating, setCreating] = useState(false);
  const [toggle, setToggle] = useState<OrgSummary | null>(null);
  const [busy, setBusy] = useState(false);
  const open = (o: OrgSummary) => router.push(`/organization/view?id=${o.id}`);

  const cols: Column<OrgSummary>[] = [
    {
      key: "name",
      label: "Organization",
      sort: "name",
      render: (o) => (
        <div className="flex items-center gap-3">
          <span className={`grid size-10 shrink-0 place-items-center rounded-xl text-white ${o.type === "public" ? "bg-accent-gradient" : "bg-brand-gradient"}`}>{o.type === "public" ? <Globe2 className="size-5" /> : <Building2 className="size-5" />}</span>
          <div className="min-w-0">
            <div className="truncate font-semibold">{o.name}</div>
            <div className="truncate text-xs text-muted">/{o.slug}{o.description ? ` · ${o.description}` : ""}</div>
          </div>
        </div>
      ),
    },
    { key: "type", label: "Type", sort: "type", render: (o) => (o.type === "public" ? <Badge tone="accent">Public portal</Badge> : <Badge tone="muted">Organization</Badge>) },
    { key: "admins", label: "Admins", render: (o) => <span className="block max-w-[200px] truncate text-sm">{o.admins.length ? o.admins.map((a) => a.name).join(", ") : <span className="text-xs text-muted">{o.type === "public" ? "Managed by super administrators" : "No admin"}</span>}</span> },
    { key: "members", label: "Members", render: (o) => <b>{o.members}</b> },
    { key: "groups", label: "Groups", render: (o) => o.groups },
    { key: "roles", label: "Roles", render: (o) => o.customRoles },
    { key: "status", label: "Status", sort: "status", render: (o) => (o.status === "active" ? <Badge tone="green">Active</Badge> : <Badge tone="red">Suspended</Badge>) },
    { key: "created", label: "Created", sort: "created", render: (o) => <span className="text-xs text-muted">{fmtDate(o.createdAt)}</span> },
    {
      key: "actions",
      label: <span className="sr-only">Actions</span>,
      className: "w-12 text-right",
      render: (o) => (
        <RowActions
          label={`Actions for ${o.name}`}
          actions={[
            { label: "Open", icon: Eye, onClick: () => open(o) },
            { label: o.status === "active" ? "Suspend" : "Reactivate", icon: o.status === "active" ? PauseCircle : PlayCircle, onClick: () => setToggle(o), hidden: o.type === "public", danger: o.status === "active" },
          ]}
        />
      ),
    },
  ];

  return (
    <div>
      {flash && <Notice kind={flash.kind} onClose={() => setFlash(null)}>{flash.text}</Notice>}
      {list.error && <Notice kind="error">{list.error}</Notice>}
      <Toolbar>
        <SearchBox value={list.search} onChange={list.setSearch} placeholder="Search name, short code or description" />
        <Select label="Filter by status" value={status} onChange={setStatus} options={[{ value: "", label: "Any status" }, { value: "active", label: "Active" }, { value: "suspended", label: "Suspended" }]} />
        <Select label="Filter by type" value={type} onChange={setType} options={[{ value: "", label: "All types" }, { value: "tenant", label: "Organizations" }, { value: "public", label: "Public portal" }]} />
        <Button icon={Plus} className="sm:ml-auto" onClick={() => setCreating(true)}>New organization</Button>
      </Toolbar>
      <DataTable cols={cols} rows={list.rows} rowKey={(o) => o.id} sort={list.sort} onSort={list.setSort} loading={list.loading} onRowClick={open} minWidth={1080} empty={list.search || status || type ? "No organizations match these filters." : "No organizations yet."} />
      {list.data && <Pagination page={list.page} pages={list.data.pages} total={list.data.total} limit={list.limit} onPage={list.setPage} onLimit={list.setLimit} />}

      <CreateOrg
        open={creating}
        onClose={() => setCreating(false)}
        onDone={(text) => {
          setCreating(false);
          setFlash({ kind: "success", text });
          list.reload();
          onChanged?.();
        }}
      />
      <Confirm
        open={!!toggle}
        onClose={() => setToggle(null)}
        loading={busy}
        danger={toggle?.status === "active"}
        title={toggle?.status === "active" ? `Suspend ${toggle?.name}?` : `Reactivate ${toggle?.name}?`}
        confirmLabel={toggle?.status === "active" ? "Suspend" : "Reactivate"}
        message={toggle?.status === "active" ? "Members won't be able to enter this organization until it is reactivated. Nothing is deleted." : "Members can enter this organization again."}
        onConfirm={async () => {
          setBusy(true);
          try {
            await adminApi.updateOrg(toggle!.id, { status: toggle!.status === "active" ? "suspended" : "active" });
            setFlash({ kind: "success", text: `${toggle!.name} is now ${toggle!.status === "active" ? "suspended" : "active"}.` });
            list.reload();
            onChanged?.();
          } catch (e) {
            setFlash({ kind: "error", text: (e as ApiError).message });
          } finally {
            setToggle(null);
            setBusy(false);
          }
        }}
      />
    </div>
  );
}

function CreateOrg({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: (t: React.ReactNode) => void }) {
  const blank = { name: "", slug: "", description: "", adminName: "", adminEmail: "", adminPhone: "" };
  const [f, setF] = useState(blank);
  const [err, setErr] = useState<{ field?: string; msg: string } | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (open) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setF(blank);
      setErr(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const fieldErr = (k: string) => (err?.field === k ? err.msg : undefined);

  async function submit() {
    setBusy(true);
    setErr(null);
    try {
      const r = await adminApi.createOrg({
        name: f.name,
        slug: f.slug || undefined,
        description: f.description || undefined,
        admin: { name: f.adminName, email: f.adminEmail, phone: f.adminPhone || undefined },
      });
      const a = r.admin;
      onDone(
        r.adminError ? (
          <>{r.org.name} was created, but the admin couldn&apos;t be added: {r.adminError}</>
        ) : a && !a.emailSent && a.tempPassword ? (
          <>{r.org.name} was created. The email to {a.member.email} couldn&apos;t be sent. Share this temporary password: <TempPassword value={a.tempPassword} /></>
        ) : (
          <>{r.org.name} was created. {a?.created ? `Login details were emailed to ${a.member.email}.` : `${a?.member.name} can now sign in and choose ${r.org.name}.`}</>
        ),
      );
    } catch (e) {
      const a = e as ApiError;
      setErr({ field: a.field?.replace(/^admin\./, "admin_"), msg: a.message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      wide
      title="New organization"
      sub="The person you add here becomes the Organization Admin and gets an email to sign in."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button icon={Plus} loading={busy} onClick={submit}>Create organization</Button>
        </>
      }
    >
      {err && !["name", "slug", "admin_name", "admin_email", "admin_phone"].includes(err.field ?? "") && <Notice kind="error">{err.msg}</Notice>}
      <div className="text-xs font-bold uppercase tracking-wider text-brand">Organization</div>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        <Field label="Name" error={fieldErr("name")}>
          <input className={inputCls} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="e.g. ABC Institute of Technology" />
        </Field>
        <Field label="Short code (optional)" hint="Lowercase letters, numbers and dashes. Generated from the name if empty." error={fieldErr("slug")}>
          <input className={inputCls} value={f.slug} onChange={(e) => setF({ ...f, slug: e.target.value.toLowerCase() })} placeholder="abc-tech" />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Description (optional)">
            <input className={inputCls} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
          </Field>
        </div>
      </div>
      <div className="mt-6 text-xs font-bold uppercase tracking-wider text-brand">Organization Admin</div>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        <Field label="Full name" error={fieldErr("admin_name")}>
          <input className={inputCls} value={f.adminName} onChange={(e) => setF({ ...f, adminName: e.target.value })} />
        </Field>
        <Field label="Email" error={fieldErr("admin_email")}>
          <input className={inputCls} type="email" value={f.adminEmail} onChange={(e) => setF({ ...f, adminEmail: e.target.value })} />
        </Field>
        <Field label="Mobile (optional)" error={fieldErr("admin_phone")}>
          <input className={inputCls} inputMode="numeric" value={f.adminPhone} onChange={(e) => setF({ ...f, adminPhone: e.target.value })} />
        </Field>
      </div>
    </Modal>
  );
}
