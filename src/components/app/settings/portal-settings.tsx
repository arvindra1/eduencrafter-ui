"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRightLeft, Briefcase, Globe2, GraduationCap, LayoutTemplate, ListTree, Megaphone, Paintbrush, Palette, Save, School, UserPlus } from "lucide-react";
import { adminApi, type PortalSettings as Portal } from "@/lib/admin-api";
import { ApiError } from "@/lib/auth-api";
import { Button, Card, Field, inputCls, Loading, Notice, PageHeader, Tabs, Toggle, type TabDef } from "../kit";
import { useTab } from "../organization/organization-page";
import { BrandingEditor } from "./branding-editor";
import { CmsNavigationTab, CmsPagesTab, CmsRedirectsAssetsTab, CmsThemeTab } from "./portal-cms-tabs";

const tabs: TabDef[] = [
  { key: "access", label: "Sign-up & access", icon: UserPlus },
  { key: "signin", label: "Sign-in screen", icon: Megaphone },
  { key: "branding", label: "Branding", icon: Palette },
  { key: "cms-theme", label: "Website & Theme", icon: Paintbrush },
  { key: "cms-nav", label: "Navigation", icon: ListTree },
  { key: "cms-pages", label: "Pages & Builder", icon: LayoutTemplate },
  { key: "cms-assets", label: "Redirects & Assets", icon: ArrowRightLeft },
];

const types = [
  { k: "student", l: "Learner", d: "Students and professionals", icon: GraduationCap },
  { k: "college", l: "College", d: "TPO, faculty, admin", icon: School },
  { k: "corporate", l: "Company", d: "L&D, HR, managers", icon: Briefcase },
];

type PublicOrg = { id: string; name: string; slug: string; members: number };

/** The public portal: who can sign up, what the sign-in screen shows and the platform branding. Super administrators only. */
export function PortalSettings() {
  const [data, setData] = useState<{ portal: Portal; publicOrg: PublicOrg } | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    adminApi.getPortal().then(setData).catch((e) => setErr((e as ApiError).message));
  }, []);
  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader icon={Globe2} title="Portal Settings" sub="The public portal: self sign-up, the sign-in screen and the platform's default branding" />
      {err && <Notice kind="error">{err}</Notice>}
      {!data ? (
        !err && <Loading />
      ) : (
        <Suspense fallback={<Loading />}>
          <PortalTabs portal={data.portal} publicOrg={data.publicOrg} onSaved={setData} />
        </Suspense>
      )}
    </div>
  );
}

function PortalTabs({ portal, publicOrg, onSaved }: { portal: Portal; publicOrg: PublicOrg; onSaved: (d: { portal: Portal; publicOrg: PublicOrg }) => void }) {
  const [tab, setTab] = useTab(tabs);
  const [f, setF] = useState<Portal>(portal);
  const [err, setErr] = useState<{ field?: string; msg: string } | null>(null);
  const [ok, setOk] = useState("");
  const [busy, setBusy] = useState(false);
  const fe = (k: string) => (err?.field === k ? err.msg : undefined);

  async function save() {
    setBusy(true);
    setErr(null);
    setOk("");
    try {
      const d = await adminApi.savePortal(f);
      onSaved(d);
      setF(d.portal);
      setOk("Portal settings saved.");
    } catch (e) {
      const a = e as ApiError;
      setErr({ field: a.field, msg: a.message });
    } finally {
      setBusy(false);
    }
  }

  const saveBar = (
    <div className="flex justify-end">
      <Button icon={Save} loading={busy} onClick={save}>Save settings</Button>
    </div>
  );

  return (
    <>
      <Tabs id="portal" tabs={tabs} value={tab} onChange={setTab} />
      {ok && <Notice onClose={() => setOk("")}>{ok}</Notice>}
      {err && !err.field && <Notice kind="error">{err.msg}</Notice>}

      {tab === "access" && (
        <div className="space-y-5">
          <Card className="p-6">
            <h2 className="font-display text-lg font-bold">Self sign-up</h2>
            <p className="mt-1 text-sm text-muted">
              People who sign up on their own join the <b className="text-fg">{publicOrg.name}</b> organization ({publicOrg.members} members).{" "}
              <Link href={`/organization/view?id=${publicOrg.id}`} className="font-semibold text-brand hover:underline">Manage its members</Link>
            </p>
            <div className="mt-5 space-y-4">
              <Toggle checked={f.allowSignup} onChange={(v) => setF({ ...f, allowSignup: v })} label="Allow anyone to create an account" sub="When off, the “Create an account” option disappears and only administrators can add people." />
              <div className={f.allowSignup ? "" : "pointer-events-none opacity-50"}>
                <div className="mb-2 text-xs font-semibold text-muted">Account types shown on the sign-up form</div>
                <div className="grid gap-2 sm:grid-cols-3">
                  {types.map((t) => {
                    const on = f.signupTypes.includes(t.k);
                    return (
                      <button key={t.k} type="button" onClick={() => setF({ ...f, signupTypes: on ? f.signupTypes.filter((x) => x !== t.k) : [...f.signupTypes, t.k] })} className={`flex items-center gap-3 rounded-2xl border p-3 text-left transition-colors ${on ? "border-brand bg-brand/8" : "border-line hover:border-brand/40"}`}>
                        <t.icon className={`size-5 ${on ? "text-brand" : "text-muted"}`} />
                        <span>
                          <span className="block text-sm font-semibold">{t.l}</span>
                          <span className="block text-xs text-muted">{t.d}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
                {fe("signupTypes") && <p className="mt-2 text-xs text-red-500">{fe("signupTypes")}</p>}
                <div className="mt-5 max-w-sm">
                  <Field label="Role given to new sign-ups" error={fe("signupRole")}>
                    <select className={inputCls} value={f.signupRole} onChange={(e) => setF({ ...f, signupRole: e.target.value as Portal["signupRole"] })}>
                      <option value="learner">Learner</option>
                      <option value="tutor">Tutor</option>
                    </select>
                  </Field>
                </div>
              </div>
            </div>
          </Card>
          {saveBar}
        </div>
      )}

      {tab === "signin" && (
        <div className="space-y-5">
          <Card className="p-6">
            <h2 className="font-display text-lg font-bold">Announcement</h2>
            <p className="mt-1 text-sm text-muted">Shown above the sign-in and sign-up forms, e.g. planned maintenance. Leave empty to hide.</p>
            <div className="mt-4">
              <Field label="Message" hint={`${f.announcement.length}/280`} error={fe("announcement")}>
                <textarea className={`${inputCls} resize-none`} rows={3} maxLength={280} value={f.announcement} onChange={(e) => setF({ ...f, announcement: e.target.value })} placeholder="e.g. The portal will be down for maintenance on Sunday 2–4 AM." />
              </Field>
            </div>
          </Card>
          <Card className="p-6">
            <h2 className="font-display text-lg font-bold">Support contact</h2>
            <p className="mt-1 text-sm text-muted">Shown at the bottom of the sign-in screens so people know whom to contact.</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label="Support email" error={fe("supportEmail")}>
                <input className={inputCls} type="email" value={f.supportEmail} onChange={(e) => setF({ ...f, supportEmail: e.target.value })} placeholder="support@example.com" />
              </Field>
              <Field label="Support phone" error={fe("supportPhone")}>
                <input className={inputCls} value={f.supportPhone} onChange={(e) => setF({ ...f, supportPhone: e.target.value })} placeholder="+91 98XXXXXXXX" />
              </Field>
            </div>
          </Card>
          {saveBar}
        </div>
      )}

      {tab === "branding" && (
        <div>
          <Notice kind="info">This is the platform default: the sign-in screen, super administrators and every organization that hasn&apos;t set its own LMS Settings use it.</Notice>
          <BrandingEditor orgId={publicOrg.id} orgName="the platform" />
        </div>
      )}

      {tab === "cms-theme" && <CmsThemeTab />}
      {tab === "cms-nav" && <CmsNavigationTab />}
      {tab === "cms-pages" && <CmsPagesTab />}
      {tab === "cms-assets" && <CmsRedirectsAssetsTab />}
    </>
  );
}
