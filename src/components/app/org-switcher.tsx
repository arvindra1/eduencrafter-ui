"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Building2, Check, ChevronsUpDown, Globe2, Loader2, Search, ShieldCheck } from "lucide-react";
import { useSession } from "./session";

/** Switch between the organizations the user belongs to (super admins see all). */
export function OrgSwitcher() {
  const { session, switchOrg } = useSession();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const h = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  const active = session.activeOrg;
  if (session.isSuperAdmin)
    // super administrators work outside organizations
    return (
      <div className="flex min-w-0 items-center gap-2 rounded-xl border border-line bg-surface px-2.5 py-1.5">
        <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-accent-gradient text-white"><ShieldCheck className="size-4" /></span>
        <span className="min-w-0">
          <span className="block truncate text-sm font-bold leading-tight">Platform</span>
          <span className="block truncate text-[10px] text-muted">Super Administrator</span>
        </span>
      </div>
    );
  const list = session.orgs.filter((o) => !q || o.name.toLowerCase().includes(q.toLowerCase()));
  const Icon = active?.type === "public" ? Globe2 : Building2;

  return (
    <div ref={ref} className="relative min-w-0">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label="Switch organization"
        className="flex max-w-[52vw] items-center gap-2 rounded-xl border border-line bg-surface px-2.5 py-1.5 text-left transition-colors hover:border-brand/40 sm:max-w-64"
      >
        <span className={`grid size-7 shrink-0 place-items-center rounded-lg text-white ${active?.type === "public" ? "bg-accent-gradient" : "bg-brand-gradient"}`}>
          <Icon className="size-4" />
        </span>
        <span className="min-w-0">
          <span className="block truncate text-sm font-bold leading-tight">{active?.name ?? "Choose organization"}</span>
          <span className="block truncate text-[10px] text-muted">{session.orgs.length > 1 ? `${session.orgs.length} organizations` : "Organization"}</span>
        </span>
        {session.orgs.length > 1 && <ChevronsUpDown className="size-4 shrink-0 text-muted" />}
      </button>
      <AnimatePresence>
        {open && session.orgs.length > 1 && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.97 }}
            transition={{ duration: 0.15 }}
            className="absolute left-0 top-12 z-50 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl"
          >
            <div className="border-b border-line p-2">
              <label className="relative block">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
                <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find organization" className="w-full rounded-xl bg-bg/70 py-2 pl-9 pr-3 text-sm outline-none" />
              </label>
            </div>
            <ul className="max-h-80 overflow-y-auto p-1.5">
              {list.map((o) => (
                <li key={o.id}>
                  <button
                    disabled={!!busy}
                    onClick={async () => {
                      if (o.id === active?.id) return setOpen(false);
                      setBusy(o.id);
                      try {
                        await switchOrg(o.id);
                        setOpen(false);
                      } finally {
                        setBusy(null);
                      }
                    }}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-surface-2 ${o.id === active?.id ? "bg-brand/8" : ""}`}
                  >
                    <span className={`grid size-8 shrink-0 place-items-center rounded-lg text-white ${o.type === "public" ? "bg-accent-gradient" : "bg-brand-gradient"}`}>
                      {o.type === "public" ? <Globe2 className="size-4" /> : <Building2 className="size-4" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{o.name}</span>
                      <span className="block truncate text-[11px] text-muted">{o.roles.map((r) => r.name).join(", ")}</span>
                    </span>
                    {busy === o.id ? <Loader2 className="size-4 animate-spin text-brand" /> : o.id === active?.id && <Check className="size-4 text-brand" />}
                  </button>
                </li>
              ))}
              {list.length === 0 && <li className="px-3 py-4 text-center text-sm text-muted">No organizations match</li>}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
