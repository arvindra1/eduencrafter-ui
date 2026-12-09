"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Mail, Save, Send } from "lucide-react";
import { adminApi, type SMTPInfo } from "@/lib/admin-api";
import { ApiError } from "@/lib/auth-api";
import { Badge, Button, Card, Field, inputCls, Loading, Notice } from "../kit";
import { useUser } from "../session";

const presets = [
  { l: "Gmail / Workspace", host: "smtp.gmail.com", port: 587, secure: false },
  { l: "Microsoft 365", host: "smtp.office365.com", port: 587, secure: false },
  { l: "Zoho", host: "smtp.zoho.in", port: 465, secure: true },
  { l: "Amazon SES", host: "email-smtp.ap-south-1.amazonaws.com", port: 587, secure: false },
];

/** Global Settings → Email (SMTP): one mail server for every organization (OTP, invitations, password resets). */
export function SmtpSettings() {
  const user = useUser();
  const [info, setInfo] = useState<SMTPInfo | null>(null);
  const [f, setF] = useState({ host: "", port: 587, secure: false, username: "", password: "", from: "" });
  const [to, setTo] = useState(user.email);
  const [flash, setFlash] = useState<{ kind: "success" | "error" | "info"; text: string } | null>(null);
  const [err, setErr] = useState<{ field?: string; msg: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    adminApi
      .getSMTP()
      .then((i) => {
        setInfo(i);
        setF({ host: i.host ?? "", port: i.port ?? 587, secure: i.secure ?? false, username: i.username ?? "", password: "", from: i.from ?? "" });
      })
      .catch((e) => setFlash({ kind: "error", text: (e as ApiError).message }));
  }, []);

  const fe = (k: string) => (err?.field === k ? err.msg : undefined);

  async function save() {
    setSaving(true);
    setErr(null);
    try {
      const i = await adminApi.saveSMTP({ ...f, port: Number(f.port) });
      setInfo(i);
      setF((x) => ({ ...x, password: "" }));
      setFlash({ kind: "success", text: "SMTP settings saved. All portal emails (OTP, invitations, password resets) now use this server." });
    } catch (e) {
      const a = e as ApiError;
      setErr({ field: a.field, msg: a.message });
    } finally {
      setSaving(false);
    }
  }

  async function test() {
    setTesting(true);
    setFlash(null);
    try {
      // test the form as typed (unsaved values included); an empty password reuses the saved one
      const r = await adminApi.testSMTP(to, f.host ? { ...f, port: Number(f.port) } : undefined);
      setFlash({ kind: "success", text: `Test email sent to ${r.sentTo}. Check the inbox (and spam folder).` });
    } catch (e) {
      setFlash({ kind: "error", text: (e as ApiError).message });
    } finally {
      setTesting(false);
    }
  }

  if (!info) return flash ? <Notice kind="error">{flash.text}</Notice> : <Loading />;

  return (
    <div>
      {flash && <Notice kind={flash.kind} onClose={() => setFlash(null)}>{flash.text}</Notice>}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Card className="p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="grid size-11 place-items-center rounded-2xl bg-brand-gradient text-white"><Mail className="size-5" /></span>
              <div>
                <h2 className="font-display text-lg font-bold">Email (SMTP)</h2>
                <p className="text-xs text-muted">Used by every organization for sign-in codes, invitations and password resets</p>
              </div>
            </div>
            {info.source === "db" ? <Badge tone="green">Configured</Badge> : info.source === "env" ? <Badge tone="accent">Using server defaults</Badge> : <Badge tone="red">Not configured</Badge>}
          </div>

          {info.source === "none" && (
            <div className="mt-5"><Notice kind="info">No email server is set up yet. {info.devLogOtp ? "OTPs and temporary passwords are only written to the auth service log (development mode)." : "Users won't receive OTPs until SMTP is configured."}</Notice></div>
          )}
          {err && !["host", "port", "username", "password", "from"].includes(err.field ?? "") && <div className="mt-5"><Notice kind="error">{err.msg}</Notice></div>}

          <div className="mt-5 flex flex-wrap gap-2">
            {presets.map((p) => (
              <button key={p.l} type="button" onClick={() => setF({ ...f, host: p.host, port: p.port, secure: p.secure })} className="rounded-full border border-line px-3 py-1.5 text-xs font-semibold hover:border-brand/50 hover:text-brand">
                {p.l}
              </button>
            ))}
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-[minmax(0,1fr)_140px]">
            <Field label="SMTP host" error={fe("host")}>
              <input className={inputCls} value={f.host} onChange={(e) => setF({ ...f, host: e.target.value })} placeholder="smtp.example.com" />
            </Field>
            <Field label="Port" error={fe("port")}>
              <input className={inputCls} inputMode="numeric" value={f.port} onChange={(e) => setF({ ...f, port: Number(e.target.value.replace(/\D/g, "")) || 0 })} />
            </Field>
            <Field label="Username" error={fe("username")}>
              <input className={inputCls} value={f.username} onChange={(e) => setF({ ...f, username: e.target.value })} autoComplete="off" />
            </Field>
            <div />
            <Field label="Password / app password" hint={info.passwordSet ? "Leave empty to keep the saved password." : undefined} error={fe("password")}>
              <input className={inputCls} type="password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} autoComplete="new-password" placeholder={info.passwordSet ? "••••••••" : ""} />
            </Field>
            <div />
            <Field label="From address" hint='e.g. EduEncrafters <no-reply@eduencrafters.com>' error={fe("from")}>
              <input className={inputCls} value={f.from} onChange={(e) => setF({ ...f, from: e.target.value })} />
            </Field>
          </div>
          <label className="mt-4 flex cursor-pointer items-center gap-3 text-sm">
            <input type="checkbox" checked={f.secure} onChange={(e) => setF({ ...f, secure: e.target.checked })} className="size-4 accent-[var(--color-brand)]" />
            Use SSL/TLS from the start (usually port 465). Leave off for STARTTLS on 587.
          </label>
          <div className="mt-6 flex justify-end">
            <Button icon={Save} loading={saving} onClick={save}>Save settings</Button>
          </div>
        </Card>

        <div className="space-y-5">
          <Card className="p-5">
            <h3 className="font-display font-bold">Send a test email</h3>
            <p className="mt-1 text-xs text-muted">Checks the values in the form, even before you save them.</p>
            <input className={`${inputCls} mt-3`} type="email" value={to} onChange={(e) => setTo(e.target.value)} />
            <Button className="mt-3 w-full" variant="secondary" icon={Send} loading={testing} onClick={test}>Send test</Button>
          </Card>
          <Card className="p-5 text-sm">
            <h3 className="font-display font-bold">Good to know</h3>
            <ul className="mt-3 space-y-2 text-muted">
              {["The password is stored encrypted and is never shown again.", "For Gmail, create an App Password (2-step verification required).", "Changes apply immediately, with no restart."].map((t) => (
                <li key={t} className="flex gap-2"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-brand" /> {t}</li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}
