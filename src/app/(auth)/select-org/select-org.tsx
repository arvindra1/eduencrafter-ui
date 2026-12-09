"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowRight, Building2, Globe2, Loader2, LogOut, Search, ShieldCheck } from "lucide-react";
import { AuthHeading } from "@/components/auth/auth-shell";
import { FormError } from "@/components/auth/fields";
import { ApiError, authApi, type SessionInfo } from "@/lib/auth-api";

/** Shown after sign-in when the user belongs to more than one organization. */
export function SelectOrg() {
  const router = useRouter();
  const [s, setS] = useState<SessionInfo | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");

  useEffect(() => {
    authApi
      .me()
      .then(setS)
      .catch(() => router.replace("/login"));
  }, [router]);

  if (!s)
    return (
      <div className="grid h-72 place-items-center">
        <Loader2 className="size-6 animate-spin text-brand" />
      </div>
    );

  const list = s.orgs.filter((o) => !q || o.name.toLowerCase().includes(q.toLowerCase()));

  async function pick(id: string) {
    setBusy(id);
    setError("");
    try {
      await authApi.switchOrg(id);
      router.push("/dashboard");
    } catch (e) {
      setError((e as ApiError).message);
      setBusy(null);
    }
  }

  return (
    <div>
      <AuthHeading
        eyebrow={s.isSuperAdmin ? "Super administrator" : "Choose workspace"}
        title={<>Where would you like <span className="text-gradient">to go?</span></>}
        sub={`Hi ${s.user.name.split(" ")[0]}, you have access to ${s.orgs.length} organizations. You can switch any time from the top bar.`}
      />
      {s.orgs.length > 5 && (
        <label className="relative mb-4 block">
          <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search organizations" className="w-full rounded-2xl border border-line bg-bg/70 py-3 pl-11 pr-4 text-sm outline-none focus:border-brand/50 focus:ring-4 focus:ring-brand/10" />
        </label>
      )}
      <div className="max-h-[52vh] space-y-3 overflow-y-auto pr-1">
        {list.map((o, i) => {
          const isPublic = o.type === "public";
          return (
            <motion.button
              key={o.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              onClick={() => pick(o.id)}
              disabled={!!busy}
              className="group flex w-full items-center gap-4 rounded-2xl border border-line bg-surface p-4 text-left transition-all hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-[0_16px_40px_-20px_rgb(var(--glow)/0.6)] disabled:opacity-60"
            >
              <span className={`grid size-12 shrink-0 place-items-center rounded-2xl text-white ${isPublic ? "bg-accent-gradient" : "bg-brand-gradient"}`}>
                {isPublic ? <Globe2 className="size-6" /> : <Building2 className="size-6" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-display font-bold">{o.name}</span>
                <span className="mt-1 flex flex-wrap gap-1">
                  {o.roles.map((r) => (
                    <span key={r.id} className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${r.key === "super_admin" ? "bg-accent/15 text-accent" : "bg-brand/10 text-brand"}`}>
                      {r.key === "super_admin" && <ShieldCheck className="mr-0.5 inline size-3" />}
                      {r.name}
                    </span>
                  ))}
                </span>
              </span>
              {busy === o.id ? <Loader2 className="size-5 animate-spin text-brand" /> : <ArrowRight className="size-5 text-muted transition-transform group-hover:translate-x-1 group-hover:text-brand" />}
            </motion.button>
          );
        })}
      </div>
      <div className="mt-4">
        <FormError message={error} />
      </div>
      <button
        onClick={async () => {
          await authApi.logout().catch(() => {});
          router.replace("/login");
        }}
        className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-muted hover:text-fg"
      >
        <LogOut className="size-4" /> Sign out
      </button>
    </div>
  );
}
