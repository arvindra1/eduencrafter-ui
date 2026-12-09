"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Activity, ArrowLeft, Building2, Globe2, LayoutGrid, Palette, PauseCircle, PlayCircle, ShieldCheck, Users, UsersRound } from "lucide-react";
import { adminApi, type OrgSummary } from "@/lib/admin-api";
import { ApiError } from "@/lib/auth-api";
import { Badge, Button, Confirm, Loading, Notice, Tabs, type TabDef } from "../kit";
import { BrandingEditor } from "../settings/branding-editor";
import { ActivityTable } from "./activity-table";
import { GroupsTable } from "./groups-table";
import { MembersTable } from "./members-table";
import { OrgOverview } from "./org-overview";
import { RolesTable } from "./roles-table";
import { useTab } from "./organization-page";

const tabs: TabDef[] = [
  { key: "organization", label: "Organization", icon: LayoutGrid },
  { key: "users", label: "Users", icon: Users },
  { key: "groups", label: "Groups", icon: UsersRound },
  { key: "roles", label: "Roles", icon: ShieldCheck },
  { key: "activity", label: "Activity", icon: Activity },
  { key: "lms", label: "LMS Settings", icon: Palette },
];

/** Super administrator view of one organization (/organization/view?id=…). */
export function OrgView() {
  const id = useSearchParams().get("id") ?? "";
  const [org, setOrg] = useState<OrgSummary | null>(null);
  const [err, setErr] = useState("");
  const [toggle, setToggle] = useState(false);
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useTab(tabs);
  const load = useCallback(() => adminApi.org(id).then((r) => setOrg(r.org)), [id]);
  useEffect(() => {
    load().catch((e) => setErr((e as ApiError).message));
  }, [load]);

  if (err) return <div className="mx-auto max-w-3xl"><Notice kind="error">{err}</Notice></div>;
  if (!org) return <Loading />;
  const isPublic = org.type === "public";

  return (
    <div className="mx-auto max-w-[1400px]">
      <Link href="/organization?tab=organizations" className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-fg"><ArrowLeft className="size-4" /> All organizations</Link>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <span className={`grid size-14 shrink-0 place-items-center rounded-2xl text-white shadow-lg ${isPublic ? "bg-accent-gradient" : "bg-brand-gradient"}`}>{isPublic ? <Globe2 className="size-7" /> : <Building2 className="size-7" />}</span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-2xl font-extrabold sm:text-3xl">{org.name}</h2>
              {isPublic && <Badge tone="accent">Public portal</Badge>}
              {org.status === "active" ? <Badge tone="green">Active</Badge> : <Badge tone="red">Suspended</Badge>}
            </div>
            <p className="text-sm text-muted">/{org.slug} · {org.members} members · {org.groups} groups</p>
          </div>
        </div>
        {!isPublic && (
          <Button variant={org.status === "active" ? "secondary" : "primary"} icon={org.status === "active" ? PauseCircle : PlayCircle} onClick={() => setToggle(true)}>
            {org.status === "active" ? "Suspend" : "Reactivate"}
          </Button>
        )}
      </div>
      <Tabs id="orgview" tabs={tabs} value={tab} onChange={setTab} />
      {tab === "organization" && <OrgOverview orgId={org.id} />}
      {tab === "users" && <MembersTable orgId={org.id} orgName={org.name} />}
      {tab === "groups" && <GroupsTable orgId={org.id} orgName={org.name} />}
      {tab === "roles" && <RolesTable orgId={org.id} orgName={org.name} />}
      {tab === "activity" && <ActivityTable orgId={org.id} />}
      {tab === "lms" && <BrandingEditor orgId={org.id} orgName={org.name} />}

      <Confirm
        open={toggle}
        onClose={() => setToggle(false)}
        loading={busy}
        danger={org.status === "active"}
        title={org.status === "active" ? `Suspend ${org.name}?` : `Reactivate ${org.name}?`}
        confirmLabel={org.status === "active" ? "Suspend" : "Reactivate"}
        message={org.status === "active" ? "Members won't be able to enter this organization until it is reactivated. Nothing is deleted." : "Members can enter this organization again."}
        onConfirm={async () => {
          setBusy(true);
          try {
            await adminApi.updateOrg(org.id, { status: org.status === "active" ? "suspended" : "active" });
            await load();
          } catch (e) {
            setErr((e as ApiError).message);
          } finally {
            setToggle(false);
            setBusy(false);
          }
        }}
      />
    </div>
  );
}
