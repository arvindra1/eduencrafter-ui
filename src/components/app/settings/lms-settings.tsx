"use client";

import { useState } from "react";
import { Palette } from "lucide-react";
import { PageHeader, Select } from "../kit";
import { useSession } from "../session";
import { useAllOrgs } from "../organization/org-select";
import { BrandingEditor } from "./branding-editor";

/** LMS Settings: an organization's own logo, favicon, product name and theme colour. */
export function LmsSettings() {
  const { session } = useSession();
  return session.isSuperAdmin ? <ForAnyOrg /> : <BrandingPage orgId={session.activeOrg!.id} orgName={session.activeOrg!.name} />;
}

function BrandingPage({ orgId, orgName, picker }: { orgId: string; orgName: string; picker?: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader icon={Palette} title="LMS Settings" sub={`How ${orgName} looks to its members: logo, favicon, product name and theme colour`} actions={picker} />
      <BrandingEditor key={orgId} orgId={orgId} orgName={orgName} />
    </div>
  );
}

/** Super administrators can customize any organization. */
function ForAnyOrg() {
  const orgs = useAllOrgs().filter((o) => o.type !== "public");
  const [id, setId] = useState("");
  const org = orgs.find((o) => o.id === id) ?? orgs[0];
  if (!org)
    return (
      <div className="mx-auto max-w-5xl">
        <PageHeader icon={Palette} title="LMS Settings" sub="Create an organization first. Platform branding lives in Portal Settings → Branding." />
      </div>
    );
  return <BrandingPage orgId={org.id} orgName={org.name} picker={<Select label="Organization" value={org.id} onChange={setId} options={orgs.map((o) => ({ value: o.id, label: o.name }))} />} />;
}
