"use client";

import { useEffect, useState } from "react";
import { KeyRound, Pencil, ShieldCheck, ShieldOff, Trash2, UserCheck, UserMinus, UserPlus } from "lucide-react";
import { adminApi, type PlatformUser } from "@/lib/admin-api";
import { ApiError } from "@/lib/auth-api";
import { Badge, Button, Confirm, DataTable, Field, inputCls, Modal, Notice, Pagination, PersonCell, RowActions, SearchBox, Select, TempPassword, Toolbar, fmtDate, usePaged, type Column } from "../kit";
import { useSession } from "../session";
import { MemberForm, MembersTable, addedMessage, useOrgOptions } from "./members-table";
import { OrgField, OrgFilter, useAllOrgs } from "./org-select";

type Flash = { kind: "success" | "error"; text: React.ReactNode } | null;
type Action = "reset" | "status" | "super" | "delete";

/**
 * Super administrator → Users tab. "All organizations" lists every account on the platform;
 * picking one organization switches to that organization's member management.
 */
export function PlatformUsers() {
  const orgs = useAllOrgs();
  const [orgId, setOrgId] = useState("");
  const org = orgs.find((o) => o.id === orgId);
  return (
    <div>
      <div className="mb-3 flex items-center gap-3">
        <OrgFilter orgs={orgs} value={orgId} onChange={setOrgId} />
        {org && <span className="text-xs text-muted">Managing members of <b className="text-fg">{org.name}</b></span>}
      </div>
      {org ? <MembersTable key={org.id} orgId={org.id} orgName={org.name} /> : <AllUsers />}
    </div>
  );
}

function AllUsers() {
  const { session } = useSession();
  const orgs = useAllOrgs();
  const [status, setStatus] = useState("");
  const [kind, setKind] = useState("");
  const list = usePaged((p) => adminApi.listUsers({ ...p, status, kind }), { sort: "-created", deps: [status, kind] });
  const [flash, setFlash] = useState<Flash>(null);
  const [confirm, setConfirm] = useState<{ u: PlatformUser; action: Action } | null>(null);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<PlatformUser | null>(null);
  const [adding, setAdding] = useState(false);
  const [addOrg, setAddOrg] = useState("");
  const { roles, groups } = useOrgOptions(addOrg || undefined);

  async function run() {
    if (!confirm) return;
    const { u, action } = confirm;
    setBusy(true);
    try {
      if (action === "reset") {
        const r = await adminApi.resetUserPassword(u.id);
        setFlash({ kind: "success", text: r.emailSent ? `A new temporary password was emailed to ${u.email}.` : <>Email couldn&apos;t be sent. Share this temporary password with {u.name}: <TempPassword value={r.tempPassword!} /></> });
      } else if (action === "status") {
        const next = u.status === "disabled" ? "active" : "disabled";
        await adminApi.updateUser(u.id, { status: next });
        setFlash({ kind: "success", text: `${u.name}'s account is now ${next}.` });
      } else if (action === "super") {
        await adminApi.updateUser(u.id, { isSuperAdmin: !u.isSuperAdmin });
        setFlash({ kind: "success", text: u.isSuperAdmin ? `${u.name} is no longer a super administrator.` : `${u.name} is now a super administrator and was removed from every organization.` });
      } else {
        await adminApi.deleteUser(u.id);
        setFlash({ kind: "success", text: `${u.name}'s account was deleted.` });
      }
      list.reload();
    } catch (e) {
      setFlash({ kind: "error", text: (e as ApiError).message });
    } finally {
      setConfirm(null);
      setBusy(false);
    }
  }

  const cols: Column<PlatformUser>[] = [
    { key: "user", label: "User", sort: "name", render: (u) => <PersonCell name={u.name} sub={u.email + (u.phone ? ` · ${u.phone}` : "")} you={u.id === session.user.id} /> },
    {
      key: "orgs",
      label: "Organizations & roles",
      render: (u) =>
        u.isSuperAdmin ? (
          <Badge tone="accent"><ShieldCheck className="size-3" /> Super Administrator · platform</Badge>
        ) : u.orgs.length ? (
          <div className="flex max-w-md flex-wrap gap-1">
            {u.orgs.map((o) => (
              <Badge key={o.orgId} tone={o.status === "active" ? "brand" : "red"}>
                {o.orgName}: {o.roles.join(", ") || "no role"}
              </Badge>
            ))}
          </div>
        ) : (
          <span className="text-xs text-muted">No organization</span>
        ),
    },
    {
      key: "status",
      label: "Account",
      sort: "status",
      render: (u) => (u.status === "disabled" ? <Badge tone="red">Disabled</Badge> : u.status === "pending" ? <Badge tone="muted">Unverified</Badge> : u.mustResetPassword ? <Badge tone="accent">Invited</Badge> : <Badge tone="green">Active</Badge>),
    },
    { key: "created", label: "Created", sort: "created", render: (u) => <span className="text-xs text-muted">{fmtDate(u.createdAt)}</span> },
    { key: "login", label: "Last login", sort: "lastLogin", render: (u) => <span className="text-xs text-muted">{fmtDate(u.lastLoginAt)}</span> },
    {
      key: "actions",
      label: <span className="sr-only">Actions</span>,
      className: "w-12 text-right",
      render: (u) =>
        u.id === session.user.id ? null : (
          <RowActions
            label={`Actions for ${u.name}`}
            actions={[
              { label: "Edit name & phone", icon: Pencil, onClick: () => setEditing(u) },
              { label: "Reset password", icon: KeyRound, onClick: () => setConfirm({ u, action: "reset" }), hidden: u.status === "pending" },
              { label: u.status === "disabled" ? "Enable account" : "Disable account", icon: u.status === "disabled" ? UserCheck : UserMinus, onClick: () => setConfirm({ u, action: "status" }), hidden: u.status === "pending" },
              { label: u.isSuperAdmin ? "Remove super admin" : "Make super admin", icon: u.isSuperAdmin ? ShieldOff : ShieldCheck, onClick: () => setConfirm({ u, action: "super" }), hidden: u.status !== "active" },
              { label: "Delete account", icon: Trash2, onClick: () => setConfirm({ u, action: "delete" }), danger: true },
            ]}
          />
        ),
    },
  ];

  const c = confirm;
  const text: Record<Action, { title: string; label: string; msg: React.ReactNode }> = {
    reset: { title: "Reset password?", label: "Reset password", msg: <>A new temporary password will be emailed to {c?.u.email}. They&apos;ll choose their own at next sign-in.</> },
    status: { title: c?.u.status === "disabled" ? "Enable account?" : "Disable account?", label: c?.u.status === "disabled" ? "Enable" : "Disable", msg: c?.u.status === "disabled" ? <>{c?.u.name} will be able to sign in again.</> : <>{c?.u.name} will be signed out everywhere and can&apos;t sign in to any organization.</> },
    super: { title: c?.u.isSuperAdmin ? "Remove super administrator?" : "Make super administrator?", label: "Confirm", msg: c?.u.isSuperAdmin ? <>{c?.u.name} will lose platform access. Add them to an organization if they still need access.</> : <>{c?.u.name} will manage every organization and the portal. Super administrators are not members of any organization, so their current memberships are removed.</> },
    delete: { title: "Delete account?", label: "Delete", msg: <>{c?.u.name}&apos;s account and memberships in every organization will be deleted. This can&apos;t be undone.</> },
  };

  return (
    <div>
      {flash && <Notice kind={flash.kind} onClose={() => setFlash(null)}>{flash.text}</Notice>}
      {list.error && <Notice kind="error">{list.error}</Notice>}
      <Toolbar>
        <SearchBox value={list.search} onChange={list.setSearch} placeholder="Search name, email or phone" />
        <Select label="Filter by account status" value={status} onChange={setStatus} options={[{ value: "", label: "Any status" }, { value: "active", label: "Active" }, { value: "disabled", label: "Disabled" }, { value: "pending", label: "Unverified sign-ups" }]} />
        <Select label="Filter by type" value={kind} onChange={setKind} options={[{ value: "", label: "Everyone" }, { value: "super", label: "Super administrators" }, { value: "none", label: "Not in any organization" }]} />
        <Button icon={UserPlus} className="sm:ml-auto" onClick={() => { setAddOrg(""); setAdding(true); }}>Add user</Button>
      </Toolbar>
      <DataTable cols={cols} rows={list.rows} rowKey={(u) => u.id} sort={list.sort} onSort={list.setSort} loading={list.loading} minWidth={980} empty={list.search || status || kind ? "No users match these filters." : "No users yet."} />
      {list.data && <Pagination page={list.page} pages={list.data.pages} total={list.data.total} limit={list.limit} onPage={list.setPage} onLimit={list.setLimit} />}

      <MemberForm
        open={adding}
        onClose={() => setAdding(false)}
        orgId={addOrg}
        roles={roles}
        groups={groups}
        orgPicker={<OrgField orgs={orgs} value={addOrg} onChange={setAddOrg} />}
        onDone={(r) => {
          setAdding(false);
          setFlash({ kind: "success", text: addedMessage(r, orgs.find((o) => o.id === addOrg)?.name ?? "the organization") });
          list.reload();
        }}
      />
      <EditUser user={editing} onClose={() => setEditing(null)} onDone={(u) => { setEditing(null); setFlash({ kind: "success", text: `${u.name} was updated.` }); list.reload(); }} />
      <Confirm open={!!c} onClose={() => setConfirm(null)} onConfirm={run} loading={busy} danger={c?.action === "delete"} title={c ? text[c.action].title : ""} confirmLabel={c ? text[c.action].label : ""} message={c ? text[c.action].msg : null} />
    </div>
  );
}

function EditUser({ user, onClose, onDone }: { user: PlatformUser | null; onClose: () => void; onDone: (u: PlatformUser) => void }) {
  const [f, setF] = useState({ name: "", phone: "" });
  const [err, setErr] = useState<{ field?: string; msg: string } | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (user) setF({ name: user.name, phone: user.phone ?? "" });
    setErr(null);
  }, [user]);
  return (
    <Modal
      open={!!user}
      onClose={onClose}
      title="Edit user"
      sub={user?.email}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button
            loading={busy}
            onClick={async () => {
              setBusy(true);
              setErr(null);
              try {
                onDone((await adminApi.updateUser(user!.id, f)).user);
              } catch (e) {
                const a = e as ApiError;
                setErr({ field: a.field, msg: a.message });
              } finally {
                setBusy(false);
              }
            }}
          >
            Save
          </Button>
        </>
      }
    >
      {err && !err.field && <Notice kind="error">{err.msg}</Notice>}
      <div className="space-y-4">
        <Field label="Full name" error={err?.field === "name" ? err.msg : undefined}>
          <input className={inputCls} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        </Field>
        <Field label="Mobile" error={err?.field === "phone" ? err.msg : undefined}>
          <input className={inputCls} inputMode="numeric" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
        </Field>
      </div>
    </Modal>
  );
}
