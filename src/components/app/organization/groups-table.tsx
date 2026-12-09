"use client";

import { useCallback, useEffect, useState } from "react";
import { Eye, GraduationCap, Layers, Pencil, Plus, Trash2, UserPlus, Users, X } from "lucide-react";
import { adminApi, type Group, type Member, type Org } from "@/lib/admin-api";
import { ApiError } from "@/lib/auth-api";
import { Badge, Button, Card, ChipPicker, Confirm, DataTable, Field, inputCls, Loading, Modal, Notice, Pagination, PersonCell, RowActions, SearchBox, Select, Toolbar, fmtDate, usePaged, type Column } from "../kit";
import { useCan } from "../session";
import { OrgField, OrgFilter, useAllOrgs } from "./org-select";

export const groupTypes: Record<string, { label: string; icon: React.ElementType }> = {
  class: { label: "Class", icon: GraduationCap },
  batch: { label: "Batch", icon: Layers },
  team: { label: "Team", icon: Users },
};

/**
 * Classes, batches and teams. With `orgId` it manages one organization; without it (super administrators)
 * it lists groups across every organization with an organization filter.
 */
export function GroupsTable({ orgId, orgName }: { orgId?: string; orgName?: string }) {
  const can = useCan();
  const platform = !orgId;
  const manage = platform || can("groups.manage");
  const orgs = useAllOrgs(platform);
  const [filterOrg, setFilterOrg] = useState("");
  const [type, setType] = useState("");
  const list = usePaged((p) => (orgId ? adminApi.groups(orgId, { ...p, type }) : adminApi.listAllGroups({ ...p, type, orgId: filterOrg })), { sort: "name", deps: [orgId, filterOrg, type] });
  const [flash, setFlash] = useState<{ kind: "success" | "error"; text: string } | null>(null);
  const [form, setForm] = useState<Group | "new" | null>(null);
  const [open, setOpen] = useState<Group | null>(null);
  const [del, setDel] = useState<Group | null>(null);
  const [busy, setBusy] = useState(false);

  const cols: Column<Group>[] = [
    {
      key: "name",
      label: "Group",
      sort: "name",
      render: (g) => {
        const T = groupTypes[g.type] ?? groupTypes.class;
        return (
          <div className="flex items-center gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-gradient text-white"><T.icon className="size-4" /></span>
            <div className="min-w-0">
              <div className="truncate font-semibold">{g.name}</div>
              {g.description && <div className="max-w-xs truncate text-xs text-muted">{g.description}</div>}
            </div>
          </div>
        );
      },
    },
    ...(platform ? [{ key: "org", label: "Organization", render: (g: Group) => <span className="text-sm">{g.orgName ?? "—"}</span> }] : []),
    { key: "type", label: "Type", sort: "type", render: (g) => <Badge tone="muted">{groupTypes[g.type]?.label ?? g.type}</Badge> },
    { key: "members", label: "Members", render: (g) => <span className="flex items-center gap-1.5 text-sm"><Users className="size-4 text-muted" /> {g.memberCount}</span> },
    { key: "created", label: "Created", sort: "created", render: (g) => <span className="text-xs text-muted">{fmtDate(g.createdAt)}</span> },
    {
      key: "actions",
      label: <span className="sr-only">Actions</span>,
      className: "w-12 text-right",
      render: (g) => (
        <RowActions
          label={`Actions for ${g.name}`}
          actions={[
            { label: manage ? "Members" : "View members", icon: Eye, onClick: () => setOpen(g) },
            { label: "Edit", icon: Pencil, onClick: () => setForm(g), hidden: !manage },
            { label: "Delete", icon: Trash2, onClick: () => setDel(g), danger: true, hidden: !manage },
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
        <SearchBox value={list.search} onChange={list.setSearch} placeholder="Search groups" />
        {platform && <OrgFilter orgs={orgs} value={filterOrg} onChange={setFilterOrg} />}
        <Select label="Filter by type" value={type} onChange={setType} options={[{ value: "", label: "All types" }, ...Object.entries(groupTypes).map(([k, t]) => ({ value: k, label: t.label }))]} />
        {manage && <Button icon={Plus} className="sm:ml-auto" onClick={() => setForm("new")}>New group</Button>}
      </Toolbar>
      <DataTable cols={cols} rows={list.rows} rowKey={(g) => g.id} sort={list.sort} onSort={list.setSort} loading={list.loading} onRowClick={setOpen} minWidth={platform ? 880 : 720} empty={list.search || type || filterOrg ? "No groups match these filters." : "No groups yet. Create a class or batch, then add people to it."} />
      {list.data && <Pagination page={list.page} pages={list.data.pages} total={list.data.total} limit={list.limit} onPage={list.setPage} onLimit={list.setLimit} />}

      <GroupForm
        value={form}
        onClose={() => setForm(null)}
        orgId={orgId}
        orgs={platform ? orgs : undefined}
        defaultOrg={filterOrg}
        onDone={(name) => {
          setFlash({ kind: "success", text: `${name} saved.` });
          setForm(null);
          list.reload();
        }}
      />
      <GroupDetail
        group={open}
        onClose={() => {
          setOpen(null);
          list.reload();
        }}
        manage={manage}
      />
      <Confirm
        open={!!del}
        onClose={() => setDel(null)}
        danger
        loading={busy}
        title="Delete group?"
        confirmLabel="Delete"
        message={<>{del?.name} will be deleted. Its members stay in {orgName ?? del?.orgName ?? "the organization"}.</>}
        onConfirm={async () => {
          setBusy(true);
          try {
            await adminApi.deleteGroup(del!.orgId, del!.id);
            setFlash({ kind: "success", text: `${del!.name} deleted.` });
            list.reload();
          } catch (e) {
            setFlash({ kind: "error", text: (e as ApiError).message });
          } finally {
            setDel(null);
            setBusy(false);
          }
        }}
      />
    </div>
  );
}

function GroupForm({ value, onClose, orgId, orgs, defaultOrg, onDone }: { value: Group | "new" | null; onClose: () => void; orgId?: string; orgs?: Org[]; defaultOrg?: string; onDone: (name: string) => void }) {
  const editing = value && value !== "new" ? value : null;
  const [f, setF] = useState({ name: "", type: "class", description: "" });
  const [org, setOrg] = useState("");
  const [err, setErr] = useState<{ field?: string; msg: string } | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (value) setF(editing ? { name: editing.name, type: editing.type, description: editing.description ?? "" } : { name: "", type: "class", description: "" });
    setOrg(editing?.orgId ?? orgId ?? defaultOrg ?? "");
    setErr(null);
  }, [value, editing, orgId, defaultOrg]);
  return (
    <Modal
      open={!!value}
      onClose={onClose}
      title={editing ? "Edit group" : "New group"}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button
            loading={busy}
            onClick={async () => {
              if (!org) return setErr({ field: "orgId", msg: "Choose an organization" });
              setBusy(true);
              setErr(null);
              try {
                if (editing) await adminApi.updateGroup(org, editing.id, f);
                else await adminApi.createGroup(org, f);
                onDone(f.name);
              } catch (e) {
                const a = e as ApiError;
                setErr({ field: a.field, msg: a.message });
              } finally {
                setBusy(false);
              }
            }}
          >
            {editing ? "Save" : "Create group"}
          </Button>
        </>
      }
    >
      {err && !["name", "orgId"].includes(err.field ?? "") && <Notice kind="error">{err.msg}</Notice>}
      <div className="space-y-4">
        {orgs && !editing && (
          <div>
            <OrgField orgs={orgs} value={org} onChange={setOrg} />
            {err?.field === "orgId" && <span className="mt-1 block text-xs text-red-500">{err.msg}</span>}
          </div>
        )}
        <Field label="Name" error={err?.field === "name" ? err.msg : undefined}>
          <input className={inputCls} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="e.g. CSE 2027 – Section A" />
        </Field>
        <div>
          <div className="mb-1.5 text-xs font-semibold text-muted">Type</div>
          <div className="grid grid-cols-3 gap-2">
            {Object.entries(groupTypes).map(([k, t]) => (
              <button key={k} type="button" onClick={() => setF({ ...f, type: k })} className={`flex flex-col items-center gap-1 rounded-2xl border p-3 text-sm font-semibold transition-colors ${f.type === k ? "border-transparent bg-brand-gradient text-white" : "border-line hover:border-brand/40"}`}>
                <t.icon className="size-5" /> {t.label}
              </button>
            ))}
          </div>
        </div>
        <Field label="Description (optional)">
          <textarea className={`${inputCls} resize-none`} rows={3} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
        </Field>
      </div>
    </Modal>
  );
}

/** Members of a group, with search-as-you-type to add organization members. */
function GroupDetail({ group, onClose, manage }: { group: Group | null; onClose: () => void; manage: boolean }) {
  const orgId = group?.orgId ?? "";
  const [members, setMembers] = useState<Member[] | null>(null);
  const [adding, setAdding] = useState(false);
  const [q, setQ] = useState("");
  const [found, setFound] = useState<Member[]>([]);
  const [pick, setPick] = useState<string[]>([]);
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    if (!group) return;
    setMembers((await adminApi.group(group.orgId, group.id)).members);
  }, [group]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMembers(null);
    setPick([]);
    setAdding(false);
    setQ("");
    setErr("");
    load().catch((e) => setErr((e as ApiError).message));
  }, [load]);
  useEffect(() => {
    if (!adding || !orgId) return;
    const t = setTimeout(() => adminApi.members(orgId, { search: q, limit: 30, sort: "name" }).then((r) => setFound(r.items)).catch(() => {}), 250);
    return () => clearTimeout(t);
  }, [adding, q, orgId]);

  const inGroup = new Set((members ?? []).map((m) => m.userId));
  const candidates = found.filter((m) => !inGroup.has(m.userId));

  return (
    <Modal open={!!group} onClose={onClose} title={group?.name ?? ""} sub={`${group?.orgName ? group.orgName + " · " : ""}${members?.length ?? 0} members`} wide>
      {err && <Notice kind="error">{err}</Notice>}
      {manage && (
        <div className="mb-4">
          {!adding ? (
            <Button size="sm" icon={UserPlus} onClick={() => setAdding(true)}>Add members</Button>
          ) : (
            <Card className="p-4">
              <div className="mb-2 text-xs font-semibold text-muted">Find organization members to add</div>
              <input className={`${inputCls} mb-3`} placeholder="Search name or email" value={q} onChange={(e) => setQ(e.target.value)} autoFocus />
              <ChipPicker options={candidates.map((m) => ({ id: m.userId, label: m.name, hint: m.email }))} value={pick} onChange={setPick} empty={q ? "No matching members outside this group." : "Everyone shown is already in this group."} />
              <div className="mt-3 flex gap-2">
                <Button
                  size="sm"
                  disabled={pick.length === 0}
                  onClick={async () => {
                    try {
                      const r = await adminApi.addGroupMembers(orgId, group!.id, pick);
                      setMembers(r.members);
                      setPick([]);
                      setAdding(false);
                    } catch (e) {
                      setErr((e as ApiError).message);
                    }
                  }}
                >
                  Add {pick.length || ""}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setAdding(false)}>Cancel</Button>
              </div>
            </Card>
          )}
        </div>
      )}
      {!members ? (
        <Loading />
      ) : members.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted">No members in this group yet.</p>
      ) : (
        <ul className="divide-y divide-line">
          {members.map((m) => (
            <li key={m.userId} className="flex items-center gap-3 py-3">
              <div className="min-w-0 flex-1"><PersonCell name={m.name} sub={m.roles.map((r) => r.name).join(", ")} /></div>
              {manage && (
                <button
                  aria-label={`Remove ${m.name}`}
                  onClick={async () => {
                    try {
                      await adminApi.removeGroupMember(orgId, group!.id, m.userId);
                      setMembers((list) => (list ?? []).filter((x) => x.userId !== m.userId));
                    } catch (e) {
                      setErr((e as ApiError).message);
                    }
                  }}
                  className="grid size-8 place-items-center rounded-lg text-muted hover:bg-red-500/10 hover:text-red-500"
                >
                  <X className="size-4" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}
