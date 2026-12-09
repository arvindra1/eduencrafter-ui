"use client";

import { useEffect, useState } from "react";
import { Building2, ShieldCheck, Users, UsersRound } from "lucide-react";
import { adminApi, type OrgSummary } from "@/lib/admin-api";
import { ApiError } from "@/lib/auth-api";
import { Badge, Card, Loading, Notice, PersonCell, Stats, fmtDate } from "../kit";
import { useCan } from "../session";
import { ActivityTable } from "./activity-table";

/** Organization tab: details, numbers, admins, members per role and recent activity. */
export function OrgOverview({ orgId }: { orgId: string }) {
  const can = useCan();
  const [data, setData] = useState<{ org: OrgSummary; membersByRole: { roleId: string; name: string; count: number }[] } | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    let live = true;
    adminApi.overview(orgId).then((d) => live && setData(d)).catch((e) => live && setErr((e as ApiError).message));
    return () => {
      live = false;
    };
  }, [orgId]);
  if (err) return <Notice kind="error">{err}</Notice>;
  if (!data) return <Loading />;
  const o = data.org;
  const max = Math.max(1, ...data.membersByRole.map((r) => r.count));
  return (
    <div className="space-y-6">
      <Stats
        items={[
          { label: "Members", value: o.members, icon: Users },
          { label: "Groups & classes", value: o.groups, icon: UsersRound },
          { label: "Custom roles", value: o.customRoles, icon: ShieldCheck },
          { label: "Status", value: o.status === "active" ? "Active" : "Suspended", icon: Building2, sub: `since ${fmtDate(o.createdAt)}` },
        ]}
      />
      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="p-5">
          <h3 className="font-display font-bold">About</h3>
          <dl className="mt-3 grid grid-cols-[120px_1fr] gap-y-2 text-sm">
            <dt className="text-muted">Name</dt>
            <dd className="font-semibold">{o.name}</dd>
            <dt className="text-muted">Short code</dt>
            <dd>/{o.slug}</dd>
            <dt className="text-muted">Type</dt>
            <dd>{o.type === "public" ? <Badge tone="accent">Public portal</Badge> : <Badge tone="muted">Organization</Badge>}</dd>
            {o.description && (
              <>
                <dt className="text-muted">Description</dt>
                <dd>{o.description}</dd>
              </>
            )}
          </dl>
          <h4 className="mt-5 text-xs font-bold uppercase tracking-wider text-muted">Organization admins</h4>
          <div className="mt-2 space-y-2">
            {o.admins.length ? o.admins.map((a) => <PersonCell key={a.userId} name={a.name} sub={a.email} />) : <p className="text-sm text-muted">No admin yet.</p>}
          </div>
        </Card>
        <Card className="p-5">
          <h3 className="font-display font-bold">Members by role</h3>
          <ul className="mt-4 space-y-3">
            {data.membersByRole.map((r) => (
              <li key={r.roleId}>
                <div className="mb-1 flex justify-between text-sm"><span>{r.name}</span><b>{r.count}</b></div>
                <div className="h-2 overflow-hidden rounded-full bg-surface-2"><div className="h-full rounded-full bg-brand-gradient" style={{ width: `${(r.count / max) * 100}%` }} /></div>
              </li>
            ))}
          </ul>
        </Card>
      </div>
      {can("audit.view") && (
        <div>
          <h3 className="mb-3 font-display text-lg font-bold">Recent activity</h3>
          <ActivityTable orgId={orgId} limit={10} />
        </div>
      )}
    </div>
  );
}
