"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Settings, UserRound } from "lucide-react";
import { ApiError, authApi } from "@/lib/auth-api";
import { Badge, Button, Card, Field, inputCls, Notice, PageHeader } from "./kit";
import { initials, useSession } from "./session";

export function AccountSettings() {
  const { session } = useSession();
  const router = useRouter();
  const u = session.user;
  const [f, setF] = useState({ current: "", next: "", confirm: "" });
  const [err, setErr] = useState<{ field?: string; msg: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    if (f.next !== f.confirm) return setErr({ field: "confirm", msg: "Passwords don't match" });
    setBusy(true);
    try {
      await authApi.changePassword(f.current, f.next);
      setDone(true);
      setF({ current: "", next: "", confirm: "" });
    } catch (e) {
      const a = e as ApiError;
      if (a.status === 401 && !a.field) router.replace("/login");
      setErr({ field: a.field, msg: a.message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader icon={Settings} title="Settings" sub="Your profile and sign-in security" />
      <div className="grid gap-5 lg:grid-cols-[300px_minmax(0,1fr)]">
        <Card className="p-6 text-center">
          <span className="mx-auto grid size-20 place-items-center rounded-full bg-accent-gradient font-display text-2xl font-extrabold text-white">{initials(u.name)}</span>
          <div className="mt-3 font-display text-lg font-bold">{u.name}</div>
          <div className="text-sm text-muted">{u.email}</div>
          {u.phone && <div className="text-sm text-muted">{u.phone}</div>}
          <div className="mt-4 flex flex-wrap justify-center gap-1.5">
            {session.isSuperAdmin && <Badge tone="accent">Super Administrator</Badge>}
            {session.activeOrg?.roles.map((r) => <Badge key={r.id}>{r.name}</Badge>)}
          </div>
          <div className="mt-5 rounded-2xl bg-surface-2/60 p-3 text-left text-xs text-muted">
            <div className="flex items-center gap-2 font-semibold text-fg"><UserRound className="size-4" /> Organizations</div>
            <ul className="mt-2 space-y-1">{session.orgs.map((o) => <li key={o.id} className="truncate">{o.name}</li>)}</ul>
          </div>
        </Card>
        <Card className="p-6">
          <div className="flex items-center gap-3">
            <span className="grid size-11 place-items-center rounded-2xl bg-brand-gradient text-white"><KeyRound className="size-5" /></span>
            <div>
              <h2 className="font-display text-lg font-bold">Change password</h2>
              <p className="text-xs text-muted">You&apos;ll be signed out of your other devices.</p>
            </div>
          </div>
          <form onSubmit={submit} className="mt-5 space-y-4">
            {done && <Notice kind="success" onClose={() => setDone(false)}>Password updated.</Notice>}
            {err && !["currentPassword", "newPassword", "confirm"].includes(err.field ?? "") && <Notice kind="error">{err.msg}</Notice>}
            <Field label="Current password" error={err?.field === "currentPassword" ? err.msg : undefined}>
              <input className={inputCls} type="password" autoComplete="current-password" value={f.current} onChange={(e) => setF({ ...f, current: e.target.value })} />
            </Field>
            <Field label="New password" hint="At least 8 characters, using 3 of: uppercase, lowercase, numbers, symbols." error={err?.field === "newPassword" ? err.msg : undefined}>
              <input className={inputCls} type="password" autoComplete="new-password" value={f.next} onChange={(e) => setF({ ...f, next: e.target.value })} />
            </Field>
            <Field label="Confirm new password" error={err?.field === "confirm" ? err.msg : undefined}>
              <input className={inputCls} type="password" autoComplete="new-password" value={f.confirm} onChange={(e) => setF({ ...f, confirm: e.target.value })} />
            </Field>
            <div className="flex justify-end">
              <Button type="submit" loading={busy} disabled={!f.current || !f.next}>Update password</Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
}
