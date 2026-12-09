"use client";

import { useEffect, useState } from "react";
import { adminApi, type Org } from "@/lib/admin-api";
import { Field, Select } from "../kit";

/** Every organization (id, name), for super administrator filters and pickers. */
export function useAllOrgs(enabled = true) {
  const [orgs, setOrgs] = useState<Org[]>([]);
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    adminApi.allOrgs().then((r) => live && setOrgs(r.items)).catch(() => {});
    return () => {
      live = false;
    };
  }, [enabled]);
  return orgs;
}

/** Filter for tables: "All organizations" or one. */
export function OrgFilter({ orgs, value, onChange }: { orgs: Org[]; value: string; onChange: (v: string) => void }) {
  return <Select label="Filter by organization" value={value} onChange={onChange} options={[{ value: "", label: "All organizations" }, ...orgs.map((o) => ({ value: o.id, label: o.name + (o.status !== "active" ? " (suspended)" : "") }))]} />;
}

/** Required organization field inside create forms. */
export function OrgField({ orgs, value, onChange }: { orgs: Org[]; value: string; onChange: (v: string) => void }) {
  return (
    <Field label="Organization">
      <Select label="Organization" className="w-full sm:w-full" value={value} onChange={onChange} options={[{ value: "", label: "Choose an organization…" }, ...orgs.map((o) => ({ value: o.id, label: o.name }))]} />
    </Field>
  );
}
