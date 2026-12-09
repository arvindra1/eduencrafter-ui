"use client";

import { Suspense, useEffect, useState } from "react";
import { Lock, Mail, RotateCcw, Save, ServerCog, ShieldCheck } from "lucide-react";
import { adminApi, type SecurityPolicy } from "@/lib/admin-api";
import { ApiError } from "@/lib/auth-api";
import { Button, Card, Field, inputCls, Loading, Notice, PageHeader, Tabs, Toggle, type TabDef } from "../kit";
import { useTab } from "../organization/organization-page";
import { SmtpSettings } from "./smtp-settings";

const tabs: TabDef[] = [
  { key: "email", label: "Email (SMTP)", icon: Mail },
  { key: "security", label: "Security", icon: ShieldCheck },
];

/** Settings that apply to every organization and user. Super administrators only. */
export function GlobalSettings() {
  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader icon={ServerCog} title="Global Settings" sub="Applies to every organization and every user on the platform" />
      <Suspense fallback={<Loading />}>
        <GlobalTabs />
      </Suspense>
    </div>
  );
}

function GlobalTabs() {
  const [tab, setTab] = useTab(tabs);
  return (
    <>
      <Tabs id="global" tabs={tabs} value={tab} onChange={setTab} />
      {tab === "email" && <SmtpSettings />}
      {tab === "security" && <SecuritySettings />}
    </>
  );
}

const numbers: { k: keyof SecurityPolicy; label: string; unit: string; hint: string }[] = [
  { k: "sessionHours", label: "Stay signed in for", unit: "hours", hint: "1–720. New sign-ins use this; current sessions keep their expiry." },
  { k: "otpMinutes", label: "Sign-in code valid for", unit: "minutes", hint: "2–30. Applies to sign-in, sign-up and password reset codes." },
  { k: "maxFailedLogins", label: "Lock account after", unit: "wrong passwords", hint: "3–20 attempts in a row." },
  { k: "lockoutMinutes", label: "Lock for", unit: "minutes", hint: "1–1440. Users can also reset their password to get in." },
  { k: "minPasswordLength", label: "Minimum password length", unit: "characters", hint: "8–64. Passwords also need 3 of: upper, lower, number, symbol." },
];

function SecuritySettings() {
  const [p, setP] = useState<SecurityPolicy | null>(null);
  const [defaults, setDefaults] = useState<SecurityPolicy | null>(null);
  const [err, setErr] = useState<{ field?: string; msg: string } | null>(null);
  const [ok, setOk] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    adminApi
      .getSecurity()
      .then((r) => {
        setP(r.policy);
        setDefaults(r.defaults);
      })
      .catch((e) => setErr({ msg: (e as ApiError).message }));
  }, []);
  if (!p) return err ? <Notice kind="error">{err.msg}</Notice> : <Loading />;
  return (
    <div className="space-y-5">
      {ok && <Notice onClose={() => setOk("")}>{ok}</Notice>}
      {err && !err.field && <Notice kind="error">{err.msg}</Notice>}
      <Card className="p-6">
        <div className="flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-2xl bg-brand-gradient text-white"><Lock className="size-5" /></span>
          <div>
            <h2 className="font-display text-lg font-bold">Sign-in & passwords</h2>
            <p className="text-xs text-muted">Changes apply immediately, with no restart</p>
          </div>
        </div>
        <div className="mt-5">
          <Toggle checked={p.loginOtp} onChange={(v) => setP({ ...p, loginOtp: v })} label="Ask for an emailed code at sign-in" sub="Recommended. After the password, users enter a 6-digit code sent to their email. Turning this off makes sign-in password-only." />
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {numbers.map((n) => (
            <Field key={n.k} label={`${n.label} (${n.unit})`} hint={n.hint} error={err?.field === n.k ? err.msg : undefined}>
              <input className={inputCls} inputMode="numeric" value={String(p[n.k])} onChange={(e) => setP({ ...p, [n.k]: Number(e.target.value.replace(/\D/g, "")) || 0 })} />
            </Field>
          ))}
        </div>
        <div className="mt-6 flex flex-wrap justify-end gap-2">
          {defaults && <Button variant="secondary" icon={RotateCcw} onClick={() => setP(defaults)}>Restore defaults</Button>}
          <Button
            icon={Save}
            loading={busy}
            onClick={async () => {
              setBusy(true);
              setErr(null);
              setOk("");
              try {
                setP((await adminApi.saveSecurity(p)).policy);
                setOk("Security settings saved.");
              } catch (e) {
                const a = e as ApiError;
                setErr({ field: a.field, msg: a.message });
              } finally {
                setBusy(false);
              }
            }}
          >
            Save settings
          </Button>
        </div>
      </Card>
    </div>
  );
}
