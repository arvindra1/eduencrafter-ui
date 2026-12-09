"use client";

import { useEffect, useState } from "react";
import { KeyRound, Pencil, Trash2, UserCheck, UserMinus, UserPlus } from "lucide-react";
import { adminApi, type AddMemberResult, type Group, type Member, type Role } from "@/lib/admin-api";
import { ApiError } from "@/lib/auth-api";
import { Badge, Button, ChipPicker, Confirm, DataTable, Field, inputCls, Modal, Notice, Pagination, PersonCell, RowActions, SearchBox, Select, TempPassword, Toolbar, fmtDate, usePaged, type Column } from "../kit";
import { useCan, useSession } from "../session";

type Flash = { kind: "success" | "error"; text: React.ReactNode } | null;

/** Roles and groups of one organization, for filters and pickers. */
export function useOrgOptions(orgId: string | undefined, withGroups = true) {
  const [roles, setRoles] = useState<Role[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [nonce, setNonce] = useState(0);
  useEffect(() => {
    if (!orgId) return;
    let live = true;
    adminApi.allRoles(orgId).then((r) => live && setRoles(r.items)).catch(() => {});
    if (withGroups) adminApi.allGroups(orgId).then((g) => live && setGroups(g.items)).catch(() => {});
    return () => {
      live = false;
    };
  }, [orgId, withGroups, nonce]);
  return { roles, groups, reloadOptions: () => setNonce((n) => n + 1) };
}

export function addedMessage(r: AddMemberResult, orgName: string): React.ReactNode {
  if (!r.created) return `${r.member.name} already had an account and now has access to ${orgName}.`;
  if (r.emailSent) return `${r.member.name} was added. Login details were emailed to ${r.member.email}.`;
  return <>{r.member.name} was added, but the email couldn&apos;t be sent. Share this temporary password: <TempPassword value={r.tempPassword!} /></>;
}

/** Members of one organization: search, filter, sort, page, and manage. */
export function MembersTable({ orgId, orgName }: { orgId: string; orgName: string }) {
  const { session } = useSession();
  const can = useCan();
  const manage = can("users.manage");
  const { roles, groups } = useOrgOptions(orgId, can("groups.view"));
  const [roleId, setRoleId] = useState("");
  const [groupId, setGroupId] = useState("");
  const [status, setStatus] = useState("");
  const list = usePaged((p) => adminApi.members(orgId, { ...p, roleId, groupId, status }), { sort: "-joined", deps: [orgId, roleId, groupId, status] });
  const [flash, setFlash] = useState<Flash>(null);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Member | null>(null);
  const [confirm, setConfirm] = useState<{ m: Member; action: "remove" | "reset" | "suspend" } | null>(null);
  const [busy, setBusy] = useState(false);

  async function runConfirm() {
    if (!confirm) return;
    setBusy(true);
    try {
      const { m, action } = confirm;
      if (action === "remove") {
        await adminApi.removeMember(orgId, m.userId);
        setFlash({ kind: "success", text: `${m.name} was removed from ${orgName}.` });
      } else if (action === "reset") {
        const r = await adminApi.resetMemberPassword(orgId, m.userId);
        setFlash({ kind: "success", text: r.emailSent ? `A new temporary password was emailed to ${m.email}.` : <>Email couldn&apos;t be sent. Share this temporary password with {m.name}: <TempPassword value={r.tempPassword!} /></> });
      } else {
        const next = m.status === "active" ? "suspended" : "active";
        await adminApi.updateMember(orgId, m.userId, { status: next });
        setFlash({ kind: "success", text: `${m.name} is now ${next}.` });
      }
      list.reload();
    } catch (e) {
      setFlash({ kind: "error", text: (e as ApiError).message });
    } finally {
      setConfirm(null);
      setBusy(false);
    }
  }

  const cols: Column<Member>[] = [
    { key: "user", label: "User", sort: "name", render: (m) => <PersonCell name={m.name} sub={m.email + (m.phone ? ` · ${m.phone}` : "")} you={m.userId === session.user.id} /> },
    { key: "roles", label: "Roles", render: (m) => <div className="flex flex-wrap gap-1">{m.roles.map((r) => <Badge key={r.id} tone={r.key === "org_admin" ? "accent" : "brand"}>{r.name}</Badge>)}</div> },
    { key: "groups", label: "Groups", render: (m) => <div className="flex flex-wrap gap-1">{m.groups.length ? m.groups.map((g) => <Badge key={g.id} tone="muted">{g.name}</Badge>) : <span className="text-xs text-muted">—</span>}</div> },
    { key: "status", label: "Status", sort: "status", render: (m) => (m.status !== "active" ? <Badge tone="red">Suspended</Badge> : m.mustResetPassword ? <Badge tone="accent">Invited</Badge> : <Badge tone="green">Active</Badge>) },
    { key: "joined", label: "Joined", sort: "joined", render: (m) => <span className="text-xs text-muted">{fmtDate(m.joinedAt)}</span> },
    { key: "login", label: "Last login", sort: "lastLogin", render: (m) => <span className="text-xs text-muted">{fmtDate(m.lastLoginAt)}</span> },
  ];
  if (manage)
    cols.push({
      key: "actions",
      label: <span className="sr-only">Actions</span>,
      className: "w-12 text-right",
      render: (m) =>
        m.userId === session.user.id ? null : (
          <RowActions
            label={`Actions for ${m.name}`}
            actions={[
              { label: "Edit roles & groups", icon: Pencil, onClick: () => setEditing(m) },
              { label: "Reset password", icon: KeyRound, onClick: () => setConfirm({ m, action: "reset" }) },
              { label: m.status === "active" ? "Suspend" : "Reactivate", icon: m.status === "active" ? UserMinus : UserCheck, onClick: () => setConfirm({ m, action: "suspend" }) },
              { label: "Remove from organization", icon: Trash2, onClick: () => setConfirm({ m, action: "remove" }), danger: true },
            ]}
          />
        ),
    });

  return (
    <div>
      {flash && <Notice kind={flash.kind} onClose={() => setFlash(null)}>{flash.text}</Notice>}
      {list.error && <Notice kind="error">{list.error}</Notice>}
      <Toolbar>
        <SearchBox value={list.search} onChange={list.setSearch} placeholder="Search name, email or phone" />
        <Select label="Filter by role" value={roleId} onChange={setRoleId} options={[{ value: "", label: "All roles" }, ...roles.map((r) => ({ value: r.id, label: r.name }))]} />
        {groups.length > 0 && <Select label="Filter by group" value={groupId} onChange={setGroupId} options={[{ value: "", label: "All groups" }, ...groups.map((g) => ({ value: g.id, label: g.name }))]} />}
        <Select label="Filter by status" value={status} onChange={setStatus} options={[{ value: "", label: "Any status" }, { value: "active", label: "Active" }, { value: "suspended", label: "Suspended" }]} />
        {manage && <Button icon={UserPlus} className="sm:ml-auto" onClick={() => setAdding(true)}>Add user</Button>}
      </Toolbar>
      <DataTable cols={cols} rows={list.rows} rowKey={(m) => m.userId} sort={list.sort} onSort={list.setSort} loading={list.loading} minWidth={900} empty={list.search || roleId || groupId || status ? "No users match these filters." : "No users yet. Add the first one."} />
      {list.data && <Pagination page={list.page} pages={list.data.pages} total={list.data.total} limit={list.limit} onPage={list.setPage} onLimit={list.setLimit} />}

      <MemberForm
        open={adding}
        onClose={() => setAdding(false)}
        orgId={orgId}
        roles={roles}
        groups={groups}
        onDone={(r) => {
          setAdding(false);
          setFlash({ kind: "success", text: addedMessage(r, orgName) });
          list.reload();
        }}
      />
      <EditMember
        member={editing}
        onClose={() => setEditing(null)}
        orgId={orgId}
        roles={roles}
        groups={groups}
        onDone={() => {
          setFlash({ kind: "success", text: `${editing?.name} was updated.` });
          setEditing(null);
          list.reload();
        }}
      />
      <Confirm
        open={!!confirm}
        onClose={() => setConfirm(null)}
        onConfirm={runConfirm}
        loading={busy}
        danger={confirm?.action === "remove"}
        title={confirm?.action === "remove" ? "Remove user?" : confirm?.action === "reset" ? "Reset password?" : confirm?.m.status === "active" ? "Suspend user?" : "Reactivate user?"}
        confirmLabel={confirm?.action === "remove" ? "Remove" : confirm?.action === "reset" ? "Reset password" : confirm?.m.status === "active" ? "Suspend" : "Reactivate"}
        message={
          confirm?.action === "remove" ? (
            <>{confirm.m.name} will lose access to {orgName}. Their account and other organizations are not affected.</>
          ) : confirm?.action === "reset" ? (
            <>A new temporary password will be emailed to {confirm.m.email}. They&apos;ll set their own password at next login.</>
          ) : (
            <>{confirm?.m.name} {confirm?.m.status === "active" ? "won't be able to enter" : "will regain access to"} {orgName}.</>
          )
        }
      />
    </div>
  );
}

/** Add a person to an organization. With `orgs`, the organization is picked in the form (super administrators). */
export function MemberForm({
  open,
  onClose,
  orgId,
  roles,
  groups,
  onDone,
  orgPicker,
}: {
  open: boolean;
  onClose: () => void;
  orgId: string;
  roles: Role[];
  groups: Group[];
  onDone: (r: AddMemberResult) => void;
  orgPicker?: React.ReactNode;
}) {
  const learner = roles.find((r) => r.key === "learner")?.id;
  const [f, setF] = useState({ name: "", email: "", phone: "" });
  const [roleIds, setRoleIds] = useState<string[]>([]);
  const [groupIds, setGroupIds] = useState<string[]>([]);
  const [err, setErr] = useState<{ field?: string; msg: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- reset the form each time it opens
      setF({ name: "", email: "", phone: "" });
      setErr(null);
    }
  }, [open]);
  useEffect(() => {
    // roles differ per organization: start from Learner
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setRoleIds(learner ? [learner] : []);
    setGroupIds([]);
  }, [learner, orgId, open]);

  async function submit() {
    if (!orgId) return setErr({ field: "orgId", msg: "Choose an organization" });
    setBusy(true);
    setErr(null);
    try {
      onDone(await adminApi.addMember(orgId, { ...f, roleIds, groupIds }));
    } catch (e) {
      const a = e as ApiError;
      setErr({ field: a.field, msg: a.message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add user"
      sub="New users get an email with a temporary password. Existing users are simply given access."
      wide
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button icon={UserPlus} loading={busy} onClick={submit}>Add user</Button>
        </>
      }
    >
      {err && !["name", "email", "phone", "roleIds", "orgId"].includes(err.field ?? "") && <Notice kind="error">{err.msg}</Notice>}
      {orgPicker && (
        <div className="mb-4">
          {orgPicker}
          {err?.field === "orgId" && <span className="mt-1 block text-xs text-red-500">{err.msg}</span>}
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name" error={err?.field === "name" ? err.msg : undefined}>
          <input className={inputCls} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="e.g. Priya Sharma" />
        </Field>
        <Field label="Email" error={err?.field === "email" ? err.msg : undefined}>
          <input className={inputCls} type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} placeholder="name@college.edu" />
        </Field>
        <Field label="Mobile (optional)" error={err?.field === "phone" ? err.msg : undefined}>
          <input className={inputCls} inputMode="numeric" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} placeholder="98XXXXXXXX" />
        </Field>
      </div>
      {orgId && (
        <>
          <div className="mt-5">
            <div className="mb-2 text-xs font-semibold text-muted">Roles</div>
            <ChipPicker options={roles.map((r) => ({ id: r.id, label: r.name, hint: r.description }))} value={roleIds} onChange={setRoleIds} />
            {err?.field === "roleIds" && <span className="mt-1 block text-xs text-red-500">{err.msg}</span>}
          </div>
          <div className="mt-5">
            <div className="mb-2 text-xs font-semibold text-muted">Groups / classes</div>
            <ChipPicker options={groups.map((g) => ({ id: g.id, label: g.name }))} value={groupIds} onChange={setGroupIds} empty="No groups yet. Create classes in the Groups tab." />
          </div>
        </>
      )}
    </Modal>
  );
}

function EditMember({ member, onClose, orgId, roles, groups, onDone }: { member: Member | null; onClose: () => void; orgId: string; roles: Role[]; groups: Group[]; onDone: () => void }) {
  const [roleIds, setRoleIds] = useState<string[]>([]);
  const [groupIds, setGroupIds] = useState<string[]>([]);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (member) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setRoleIds(member.roles.map((r) => r.id));
      setGroupIds(member.groups.map((g) => g.id));
      setErr("");
    }
  }, [member]);
  return (
    <Modal
      open={!!member}
      onClose={onClose}
      title={`Edit ${member?.name ?? ""}`}
      sub={member?.email}
      wide
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button
            loading={busy}
            onClick={async () => {
              setBusy(true);
              setErr("");
              try {
                await adminApi.updateMember(orgId, member!.userId, { roleIds, groupIds });
                onDone();
              } catch (e) {
                setErr((e as ApiError).message);
              } finally {
                setBusy(false);
              }
            }}
          >
            Save changes
          </Button>
        </>
      }
    >
      {err && <Notice kind="error">{err}</Notice>}
      <div className="mb-2 text-xs font-semibold text-muted">Roles</div>
      <ChipPicker options={roles.map((r) => ({ id: r.id, label: r.name, hint: r.description }))} value={roleIds} onChange={setRoleIds} />
      <div className="mb-2 mt-5 text-xs font-semibold text-muted">Groups / classes</div>
      <ChipPicker options={groups.map((g) => ({ id: g.id, label: g.name }))} value={groupIds} onChange={setGroupIds} empty="No groups yet." />
    </Modal>
  );
}
