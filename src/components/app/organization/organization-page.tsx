"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Activity, Building2, CircleUser, LayoutGrid, ShieldCheck, UserX, Users, UsersRound } from "lucide-react";
import { adminApi, type PlatformStats } from "@/lib/admin-api";
import { PageHeader, Stats, Tabs, type TabDef } from "../kit";
import { useCan, useSession } from "../session";
import { ActivityTable } from "./activity-table";
import { GroupsTable } from "./groups-table";
import { MembersTable } from "./members-table";
import { OrgOverview } from "./org-overview";
import { OrgsTable } from "./orgs-table";
import { PlatformUsers } from "./platform-users";
import { RolesTable } from "./roles-table";

/** Tab state kept in ?tab= so links and refreshes land on the same tab. */
export function useTab(tabs: TabDef[]) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const want = params.get("tab");
  const tab = tabs.find((t) => t.key === want)?.key ?? tabs[0]?.key ?? "";
  const setTab = (k: string) => {
    const p = new URLSearchParams(params.toString());
    p.set("tab", k);
    router.replace(`${pathname}?${p.toString()}`, { scroll: false });
  };
  return [tab, setTab] as const;
}

/**
 * One page for everything organization-related. Super administrators get platform-wide tabs
 * (Organizations, Users, Groups, Roles, Activity); organization members get tabs for their
 * organization, filtered by permission.
 */
export function OrganizationPage() {
  const { session } = useSession();
  return session.isSuperAdmin ? <PlatformView /> : <MemberView />;
}

function PlatformView() {
  const [stats, setStats] = useState<PlatformStats | null>(null);
  const [nonce, setNonce] = useState(0);
  useEffect(() => {
    adminApi.stats().then(setStats).catch(() => {});
  }, [nonce]);
  const tabs: TabDef[] = [
    { key: "organizations", label: "Organizations", icon: Building2, count: stats?.orgs },
    { key: "users", label: "Users", icon: Users, count: stats?.users },
    { key: "groups", label: "Groups", icon: UsersRound, count: stats?.groups },
    { key: "roles", label: "Roles", icon: ShieldCheck },
    { key: "activity", label: "Activity", icon: Activity },
  ];
  const [tab, setTab] = useTab(tabs);
  return (
    <div className="mx-auto max-w-[1400px]">
      <PageHeader icon={Building2} title="Organization" sub="Every organization on the platform, their people, groups and roles" />
      <Stats
        items={[
          { label: "Organizations", value: stats?.orgs ?? "–", icon: Building2, sub: stats ? `${stats.activeOrgs} active` : undefined },
          { label: "Users", value: stats?.users ?? "–", icon: Users, sub: stats ? `${stats.superAdmins} super admin${stats.superAdmins === 1 ? "" : "s"}` : undefined },
          { label: "Groups & classes", value: stats?.groups ?? "–", icon: UsersRound, sub: stats ? `${stats.customRoles} custom roles` : undefined },
          { label: "Unverified / disabled", value: stats ? `${stats.pendingSignups} / ${stats.disabledUsers}` : "–", icon: UserX },
        ]}
      />
      <Tabs id="platform" tabs={tabs} value={tab} onChange={setTab} />
      {tab === "organizations" && <OrgsTable onChanged={() => setNonce((n) => n + 1)} />}
      {tab === "users" && <PlatformUsers />}
      {tab === "groups" && <GroupsTable />}
      {tab === "roles" && <RolesTable />}
      {tab === "activity" && <ActivityTable />}
    </div>
  );
}

function MemberView() {
  const { session } = useSession();
  const can = useCan();
  const org = session.activeOrg!;
  const tabs: TabDef[] = [
    { key: "organization", label: "Organization", icon: LayoutGrid },
    ...(can("users.view") ? [{ key: "users", label: "Users", icon: Users }] : []),
    ...(can("groups.view") ? [{ key: "groups", label: "Groups", icon: UsersRound }] : []),
    ...(can("roles.manage") ? [{ key: "roles", label: "Roles", icon: ShieldCheck }] : []),
    ...(can("audit.view") ? [{ key: "activity", label: "Activity", icon: Activity }] : []),
  ];
  const [tab, setTab] = useTab(tabs);
  return (
    <div className="mx-auto max-w-[1400px]">
      <PageHeader icon={org.type === "public" ? CircleUser : Building2} title={org.name} sub={`Your role: ${org.roles.map((r) => r.name).join(", ")}`} />
      <Tabs id="org" tabs={tabs} value={tab} onChange={setTab} />
      {tab === "organization" && <OrgOverview orgId={org.id} />}
      {tab === "users" && <MembersTable orgId={org.id} orgName={org.name} />}
      {tab === "groups" && <GroupsTable orgId={org.id} orgName={org.name} />}
      {tab === "roles" && <RolesTable orgId={org.id} orgName={org.name} />}
      {tab === "activity" && <ActivityTable orgId={org.id} />}
    </div>
  );
}
