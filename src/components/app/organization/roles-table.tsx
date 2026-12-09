"use client";

import { useEffect, useState } from "react";
import { Check, Eye, Lock, Pencil, Plus, ShieldCheck, Trash2, Users } from "lucide-react";
import { adminApi, type Org, type Permission, type Role } from "@/lib/admin-api";
import { ApiError } from "@/lib/auth-api";
import { Badge, Button, Confirm, DataTable, Field, inputCls, Modal, Notice, Pagination, RowActions, SearchBox, Select, Toolbar, usePaged, type Column } from "../kit";
import { OrgField, OrgFilter, useAllOrgs } from "./org-select";

const PLATFORM_LABEL: Record<string, string> = { "platform.manage": "Platform administration" };

/** Permission catalog of one organization (what the caller may grant there). */
function usePermissions(orgId?: string) {
  const [perms, setPerms] = useState<Permission[]>([]);
  useEffect(() => {
    if (!orgId) return;
    let live = true;
    adminApi.permissions(orgId).then((r) => live && setPerms(r.permissions)).catch(() => {});
    return () => {
      live = false;
    };
  }, [orgId]);
  return perms;
}

/**
 * Built-in and custom roles. With `orgId` it manages one organization's roles; without it (super administrators)
 * it lists every role on the platform, including Super Administrator, with an organization filter.
 */
export function RolesTable({ orgId, orgName }: { orgId?: string; orgName?: string }) {
  const platform = !orgId;
  const orgs = useAllOrgs(platform);
  const [filterOrg, setFilterOrg] = useState("");
  const [scope, setScope] = useState("");
  const list = usePaged((p) => (orgId ? adminApi.roles(orgId, { ...p, scope }) : adminApi.listAllRoles({ ...p, scope, orgId: filterOrg })), { sort: platform ? "-system" : "", deps: [orgId, filterOrg, scope] });
  const catalog = usePermissions(orgId ?? orgs[0]?.id);
  const [flash, setFlash] = useState<{ kind: "success" | "error"; text: string } | null>(null);
  const [form, setForm] = useState<Role | "new" | null>(null);
  const [view, setView] = useState<Role | null>(null);
  const [del, setDel] = useState<Role | null>(null);
  const [busy, setBusy] = useState(false);
  const label = (k: string) => catalog.find((p) => p.key === k)?.label ?? PLATFORM_LABEL[k] ?? k;

  const cols: Column<Role>[] = [
    {
      key: "name",
      label: "Role",
      sort: platform ? "name" : undefined,
      render: (r) => (
        <div className="flex items-center gap-3">
          <span className={`grid size-9 shrink-0 place-items-center rounded-xl text-white ${r.system ? "bg-brand-gradient" : "bg-accent-gradient"}`}>{r.system ? <Lock className="size-4" /> : <ShieldCheck className="size-4" />}</span>
          <div className="min-w-0">
            <div className="flex items-center gap-2 truncate font-semibold">{r.name} {r.system && <Badge tone="muted">Built-in</Badge>}</div>
            {r.description && <div className="max-w-sm truncate text-xs text-muted">{r.description}</div>}
          </div>
        </div>
      ),
    },
    ...(platform ? [{ key: "org", label: "Organization", render: (r: Role) => <span className="text-sm">{r.system ? (r.key === "super_admin" ? "Platform" : "Every organization") : r.orgName}</span> }] : []),
    {
      key: "perms",
      label: "Permissions",
      render: (r) => (
        <div className="flex max-w-md flex-wrap gap-1">
          {r.permissions.slice(0, 3).map((p) => <Badge key={p} tone={p === "platform.manage" ? "accent" : "brand"}>{label(p)}</Badge>)}
          {r.permissions.length > 3 && <Badge tone="muted">+{r.permissions.length - 3} more</Badge>}
          {!r.permissions.length && <span className="text-xs text-muted">None</span>}
        </div>
      ),
    },
    { key: "members", label: "Members", render: (r) => <span className="flex items-center gap-1.5 text-sm"><Users className="size-4 text-muted" /> {r.members}</span> },
    {
      key: "actions",
      label: <span className="sr-only">Actions</span>,
      className: "w-12 text-right",
      render: (r) => (
        <RowActions
          label={`Actions for ${r.name}`}
          actions={[
            { label: "View permissions", icon: Eye, onClick: () => setView(r) },
            { label: "Edit", icon: Pencil, onClick: () => setForm(r), hidden: r.system },
            { label: "Delete", icon: Trash2, onClick: () => setDel(r), danger: true, hidden: r.system },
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
        <SearchBox value={list.search} onChange={list.setSearch} placeholder="Search roles" />
        {platform && <OrgFilter orgs={orgs} value={filterOrg} onChange={setFilterOrg} />}
        <Select label="Filter by kind" value={scope} onChange={setScope} options={[{ value: "", label: "All roles" }, { value: "system", label: "Built-in" }, { value: "custom", label: "Custom" }]} />
        <Button icon={Plus} className="sm:ml-auto" onClick={() => setForm("new")}>New role</Button>
      </Toolbar>
      <DataTable cols={cols} rows={list.rows} rowKey={(r) => r.id} sort={list.sort} onSort={platform ? list.setSort : undefined} loading={list.loading} onRowClick={setView} minWidth={platform ? 900 : 760} empty={list.search || scope ? "No roles match these filters." : "No roles yet."} />
      {list.data && <Pagination page={list.page} pages={list.data.pages} total={list.data.total} limit={list.limit} onPage={list.setPage} onLimit={list.setLimit} />}

      <RoleForm
        value={form}
        onClose={() => setForm(null)}
        orgId={orgId}
        orgs={platform ? orgs : undefined}
        defaultOrg={filterOrg}
        onDone={(name) => {
          setFlash({ kind: "success", text: `Role “${name}” saved.` });
          setForm(null);
          list.reload();
        }}
      />
      <Modal open={!!view} onClose={() => setView(null)} title={view?.name ?? ""} sub={view?.description}>
        <div className="mb-3 flex flex-wrap gap-2 text-xs text-muted">
          {view?.system ? <Badge tone="muted">Built-in</Badge> : <Badge tone="accent">Custom · {view?.orgName ?? orgName}</Badge>}
          <Badge tone="brand">{view?.members} member{view?.members === 1 ? "" : "s"}</Badge>
        </div>
        <ul className="space-y-2">
          {view?.permissions.map((p) => (
            <li key={p} className="flex items-start gap-3 rounded-2xl border border-line p-3">
              <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-md bg-brand text-white"><Check className="size-3.5" /></span>
              <span>
                <span className="block text-sm font-semibold">{label(p)}</span>
                <span className="block text-xs text-muted">{catalog.find((c) => c.key === p)?.description ?? (p === "platform.manage" ? "Organizations, portal and global settings" : p)}</span>
              </span>
            </li>
          ))}
          {!view?.permissions.length && <li className="text-sm text-muted">This role has no permissions.</li>}
        </ul>
      </Modal>
      <Confirm
        open={!!del}
        onClose={() => setDel(null)}
        danger
        loading={busy}
        title="Delete role?"
        confirmLabel="Delete"
        message={<>“{del?.name}” will be removed from {del?.members ?? 0} member(s). Members who only have this role must get another role first.</>}
        onConfirm={async () => {
          setBusy(true);
          try {
            await adminApi.deleteRole(del!.orgId!, del!.id);
            setFlash({ kind: "success", text: `Role “${del!.name}” deleted.` });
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

function RoleForm({ value, onClose, orgId, orgs, defaultOrg, onDone }: { value: Role | "new" | null; onClose: () => void; orgId?: string; orgs?: Org[]; defaultOrg?: string; onDone: (name: string) => void }) {
  const editing = value && value !== "new" ? value : null;
  const [org, setOrg] = useState("");
  const perms = usePermissions(org || undefined);
  const [f, setF] = useState({ name: "", description: "" });
  const [sel, setSel] = useState<string[]>([]);
  const [err, setErr] = useState<{ field?: string; msg: string } | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!value) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setF(editing ? { name: editing.name, description: editing.description ?? "" } : { name: "", description: "" });
    setSel(editing ? editing.permissions : ["org.view"]);
    setOrg(editing?.orgId ?? orgId ?? defaultOrg ?? "");
    setErr(null);
  }, [value, editing, orgId, defaultOrg]);
  return (
    <Modal
      open={!!value}
      onClose={onClose}
      title={editing ? `Edit ${editing.name}` : "New role"}
      sub="Choose exactly what people with this role can do."
      wide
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
                if (editing) await adminApi.updateRole(org, editing.id, { ...f, permissions: sel });
                else await adminApi.createRole(org, { ...f, permissions: sel });
                onDone(f.name);
              } catch (e) {
                const a = e as ApiError;
                setErr({ field: a.field, msg: a.message });
              } finally {
                setBusy(false);
              }
            }}
          >
            {editing ? "Save" : "Create role"}
          </Button>
        </>
      }
    >
      {err && !["name", "orgId"].includes(err.field ?? "") && <Notice kind="error">{err.msg}</Notice>}
      {orgs && !editing && (
        <div className="mb-4">
          <OrgField orgs={orgs} value={org} onChange={setOrg} />
          {err?.field === "orgId" && <span className="mt-1 block text-xs text-red-500">{err.msg}</span>}
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Role name" error={err?.field === "name" ? err.msg : undefined}>
          <input className={inputCls} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="e.g. Teaching Assistant" />
        </Field>
        <Field label="Description (optional)">
          <input className={inputCls} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
        </Field>
      </div>
      {org && (
        <>
          <div className="mt-5 text-xs font-semibold text-muted">Permissions</div>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {perms.map((p) => {
              const on = sel.includes(p.key);
              return (
                <button
                  key={p.key}
                  type="button"
                  disabled={!p.grantable}
                  onClick={() => setSel(on ? sel.filter((x) => x !== p.key) : [...sel, p.key])}
                  className={`flex items-start gap-3 rounded-2xl border p-3 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${on ? "border-brand/50 bg-brand/8" : "border-line hover:border-brand/30"}`}
                >
                  <span className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-md border ${on ? "border-transparent bg-brand text-white" : "border-line"}`}>{on && <Check className="size-3.5" />}</span>
                  <span>
                    <span className="block text-sm font-semibold">{p.label}</span>
                    <span className="block text-xs text-muted">{p.grantable ? p.description : "You can't grant a permission you don't have"}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </>
      )}
    </Modal>
  );
}
