"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Bell, Check, ChevronDown, ChevronsRight, Globe, LogOut, Menu, Search, Settings, User as UserIcon } from "lucide-react";
import { ThemeToggle } from "../theme-toggle";
import { allNavItems } from "@/lib/nav";
import { authApi } from "@/lib/auth-api";
import { config } from "@/lib/config";
import { THEME_COLORS } from "../branding";
import { initials, useSession, useUser } from "./session";
import { OrgSwitcher } from "./org-switcher";

// NOTE: sample notifications until the notifications service exists.
const notifications = [
  { t: "Live class starts in 30 min", d: "Kubernetes in Production", time: "now", unread: true },
  { t: "New assessment published", d: "Cloud Architecture · Module 2 quiz", time: "2h", unread: true },
  { t: "Lab graded", d: "Terraform remote state · 92/100", time: "1d", unread: false },
];

function useClickOutside(onOut: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onOut();
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [onOut]);
  return ref;
}

const pop = {
  initial: { opacity: 0, y: 8, scale: 0.97 },
  animate: { opacity: 1, y: 0, scale: 1 },
  exit: { opacity: 0, y: 6, scale: 0.97 },
  transition: { duration: 0.16 },
};

export function Topbar({ collapsed, onExpand, onOpenMobile }: { collapsed: boolean; onExpand: () => void; onOpenMobile: () => void }) {
  const user = useUser();
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState<"notif" | "user" | null>(null);
  const close = () => setOpen(null);
  const notifRef = useClickOutside(() => open === "notif" && close());
  const userRef = useClickOutside(() => open === "user" && close());
  const title = allNavItems.find((n) => pathname === n.href || pathname.startsWith(n.href + "/"))?.label ?? "Dashboard";
  const unread = notifications.filter((n) => n.unread).length;

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line bg-surface/85 px-4 backdrop-blur-xl sm:px-6">
      <button onClick={onOpenMobile} aria-label="Open menu" className="grid size-10 place-items-center rounded-xl border border-line text-muted hover:text-fg lg:hidden">
        <Menu className="size-5" />
      </button>
      {collapsed && (
        <button onClick={onExpand} aria-label="Expand sidebar" className="hidden size-10 place-items-center rounded-xl border border-line text-muted hover:text-fg lg:grid">
          <ChevronsRight className="size-5" />
        </button>
      )}

      <OrgSwitcher />
      <h1 className="hidden truncate font-display text-lg font-extrabold xl:block">{title}</h1>

      <label className="relative ml-auto hidden w-full max-w-xs lg:block">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
        <input placeholder="Search courses, labs, lessons…" aria-label="Search" className="w-full rounded-xl border border-line bg-bg/70 py-2.5 pl-10 pr-12 text-sm outline-none transition focus:border-brand/50 focus:ring-4 focus:ring-brand/10" />
        <kbd className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md border border-line px-1.5 text-[10px] font-semibold text-muted">⌘K</kbd>
      </label>

      <div className="ml-auto flex items-center gap-2 lg:ml-0">
        <div className="hidden sm:block">
          <ThemeToggle />
        </div>

        <div ref={notifRef} className="relative">
          <button onClick={() => setOpen(open === "notif" ? null : "notif")} aria-label="Notifications" className="relative grid size-10 place-items-center rounded-xl border border-line text-muted hover:text-fg">
            <Bell className="size-5" />
            {unread > 0 && (
              <span className="absolute -right-1 -top-1 grid size-5 place-items-center rounded-full bg-accent text-[10px] font-bold text-white ring-2 ring-surface">
                {unread}
              </span>
            )}
          </button>
          <AnimatePresence>
            {open === "notif" && (
              <motion.div {...pop} className="absolute right-0 top-12 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl">
                <div className="flex items-center justify-between border-b border-line px-4 py-3">
                  <span className="font-display font-bold">Notifications</span>
                  <span className="text-xs font-semibold text-brand">{unread} new</span>
                </div>
                <ul className="max-h-80 overflow-y-auto">
                  {notifications.map((n) => (
                    <li key={n.t} className="flex gap-3 border-b border-line px-4 py-3 last:border-0 hover:bg-surface-2/60">
                      <span className={`mt-1.5 size-2 shrink-0 rounded-full ${n.unread ? "bg-accent" : "bg-line"}`} />
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-semibold">{n.t}</div>
                        <div className="truncate text-xs text-muted">{n.d}</div>
                      </div>
                      <span className="text-[11px] text-muted">{n.time}</span>
                    </li>
                  ))}
                </ul>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div ref={userRef} className="relative">
          <button onClick={() => setOpen(open === "user" ? null : "user")} aria-label="Account menu" className="flex items-center gap-2 rounded-xl border border-line p-1 pr-2 hover:border-brand/40">
            <span className="grid size-8 place-items-center rounded-lg bg-accent-gradient text-xs font-bold text-white">{initials(user.name)}</span>
            <ChevronDown className={`hidden size-4 text-muted transition-transform sm:block ${open === "user" ? "rotate-180" : ""}`} />
          </button>
          <AnimatePresence>
            {open === "user" && (
              <motion.div {...pop} className="absolute right-0 top-12 w-64 overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl">
                <div className="border-b border-line px-4 py-3">
                  <div className="truncate font-bold">{user.name}</div>
                  <div className="truncate text-xs text-muted">{user.email}</div>
                </div>
                <div className="p-1.5">
                  {[
                    { l: "Profile", icon: UserIcon, href: "/settings" },
                    { l: "Settings", icon: Settings, href: "/settings" },
                  ].map((m) => (
                    <Link key={m.l} href={m.href} onClick={close} className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium hover:bg-surface-2">
                      <m.icon className="size-4 text-muted" /> {m.l}
                    </Link>
                  ))}
                  <a href={config.websiteUrl} className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium hover:bg-surface-2">
                    <Globe className="size-4 text-muted" /> Visit website
                  </a>
                  <ThemeColorPicker />
                  <div className="flex items-center justify-between rounded-xl px-3 py-2 text-sm font-medium sm:hidden">
                    Theme <ThemeToggle />
                  </div>
                  <button
                    onClick={async () => {
                      await authApi.logout().catch(() => {});
                      router.replace("/login");
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold text-red-500 hover:bg-red-500/10"
                  >
                    <LogOut className="size-4" /> Log out
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
}

/** Personal theme colour. "Default" follows the organization's LMS Settings. */
function ThemeColorPicker() {
  const { session, setSession } = useSession();
  const mine = session.user.themeColor ?? "";
  const orgDefault = session.branding.themeColor || "blue";
  const [busy, setBusy] = useState(false);
  const pick = async (c: string) => {
    if (busy || c === mine) return;
    setBusy(true);
    try {
      setSession(await authApi.setThemeColor(c));
    } catch {
      // keep the current colour; the menu stays usable
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="rounded-xl px-3 py-2">
      <div className="mb-2 flex items-center justify-between text-xs font-semibold text-muted">
        Theme colour
        <button onClick={() => pick("")} className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${mine === "" ? "bg-brand/12 text-brand" : "hover:text-fg"}`} title={`Use the organization default (${orgDefault})`}>
          Default
        </button>
      </div>
      <div className="flex gap-2" role="radiogroup" aria-label="Theme colour">
        {THEME_COLORS.map((c) => {
          const on = (mine || orgDefault) === c.key;
          return (
            <button key={c.key} role="radio" aria-checked={on} aria-label={c.label} title={c.label + (c.key === orgDefault ? " (organization default)" : "")} onClick={() => pick(c.key)} className={`grid size-7 place-items-center rounded-full ring-offset-2 ring-offset-surface transition-transform hover:scale-110 ${on ? "ring-2 ring-fg/40" : ""}`} style={{ background: c.swatch }}>
              {on && <Check className="size-3.5 text-white" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}
