"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronsLeft, Sparkles, X } from "lucide-react";
import { canSee, navGroups } from "@/lib/nav";
import { BrandMark, BrandName } from "../branding";
import { initials, useSession, useUser } from "./session";

function NavLinks({ collapsed, onNavigate, layoutKey }: { collapsed: boolean; onNavigate?: () => void; layoutKey: string }) {
  const pathname = usePathname();
  const { session } = useSession();
  // show only what the user may open in the active organization
  const groups = navGroups.map((g) => ({ ...g, items: g.items.filter((it) => canSee(it, session)) })).filter((g) => g.items.length > 0);
  return (
    <nav className="flex-1 space-y-6 overflow-y-auto overflow-x-hidden px-3 py-4 [scrollbar-width:thin]">
      {groups.map((g) => (
        <div key={g.title}>
          <div className={`mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-muted transition-opacity ${collapsed ? "opacity-0" : "opacity-100"}`}>{g.title}</div>
          <ul className="space-y-1">
            {g.items.map((it) => {
              const active = pathname === it.href || pathname.startsWith(it.href + "/");
              return (
                <li key={it.href}>
                  <Link
                    href={it.href}
                    onClick={onNavigate}
                    title={collapsed ? it.label : undefined}
                    aria-current={active ? "page" : undefined}
                    className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors ${
                      active ? "text-white" : "text-muted hover:bg-surface-2 hover:text-fg"
                    } ${collapsed ? "justify-center" : ""}`}
                  >
                    {active && (
                      <motion.span
                        layoutId={`nav-active-${layoutKey}`}
                        className="absolute inset-0 rounded-xl bg-brand-gradient shadow-[0_10px_25px_-10px_rgb(var(--glow)/0.8)]"
                        transition={{ type: "spring", stiffness: 420, damping: 34 }}
                      />
                    )}
                    <it.icon className={`relative size-5 shrink-0 transition-transform duration-300 ${active ? "" : "group-hover:scale-110"}`} />
                    {!collapsed && <span className="relative truncate">{it.label}</span>}
                    {it.badge && !collapsed && (
                      <span
                        className={`relative ml-auto rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          active ? "bg-white/25 text-white" : it.badge === "Live" ? "bg-red-500/10 text-red-500" : "bg-accent/15 text-accent"
                        }`}
                      >
                        {it.badge === "Live" && <span className="mr-1 inline-block size-1.5 animate-pulse rounded-full bg-current align-middle" />}
                        {it.badge}
                      </span>
                    )}
                    {it.badge && collapsed && <span className="absolute right-2 top-2 size-2 rounded-full bg-accent ring-2 ring-surface" />}
                    {/* tooltip when collapsed */}
                    {collapsed && (
                      <span className="pointer-events-none absolute left-full z-50 ml-3 whitespace-nowrap rounded-lg bg-fg px-2.5 py-1.5 text-xs font-semibold text-bg opacity-0 shadow-lg transition-opacity group-hover:opacity-100">
                        {it.label}
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function UserCard({ collapsed }: { collapsed: boolean }) {
  const user = useUser();
  const { session } = useSession();
  const roleLabel = session.isSuperAdmin ? "Super Administrator" : session.activeOrg?.roles.map((r) => r.name).join(", ") || "Member";
  return (
    <div className="border-t border-line p-3">
      {!collapsed && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="relative mb-3 overflow-hidden rounded-2xl bg-brand-gradient animate-gradient p-4 text-white">
          <div aria-hidden className="absolute -right-6 -top-6 size-20 animate-blob rounded-full bg-white/20 blur-xl" />
          <Sparkles className="relative size-5" />
          <div className="relative mt-2 text-sm font-bold">Explore new programs</div>
          <div className="relative mt-0.5 text-xs text-white/80">Cloud, AI, DevOps and more</div>
          <Link href="/courses" className="relative mt-3 inline-block rounded-full bg-white px-3 py-1.5 text-xs font-bold text-[#0b1730]">Browse</Link>
        </motion.div>
      )}
      <div className={`flex items-center gap-3 rounded-xl p-2 ${collapsed ? "justify-center" : ""}`}>
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-accent-gradient text-xs font-bold text-white">{initials(user.name)}</span>
        {!collapsed && (
          <div className="min-w-0">
            <div className="truncate text-sm font-bold">{user.name}</div>
            <div className="truncate text-xs text-muted">{roleLabel}</div>
          </div>
        )}
      </div>
    </div>
  );
}

/** Desktop: collapsible rail. Mobile: slide-in drawer. */
export function Sidebar({ collapsed, onToggle, mobileOpen, onMobileClose }: { collapsed: boolean; onToggle: () => void; mobileOpen: boolean; onMobileClose: () => void }) {
  const { session } = useSession();
  const b = session.branding;
  return (
    <>
      {/* desktop */}
      <motion.aside
        initial={false}
        animate={{ width: collapsed ? 84 : 272 }}
        transition={{ type: "spring", stiffness: 300, damping: 32 }}
        className="sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-line bg-surface lg:flex"
      >
        <div className={`flex h-16 items-center border-b border-line px-4 ${collapsed ? "justify-center" : "justify-between"}`}>
          <Link href="/dashboard" className="flex min-w-0 items-center gap-2">
            <BrandMark branding={b} className="size-10" />
            {!collapsed && <BrandName branding={b} />}
          </Link>
          {!collapsed && (
            <button onClick={onToggle} aria-label="Collapse sidebar" className="grid size-8 place-items-center rounded-lg text-muted hover:bg-surface-2 hover:text-fg">
              <ChevronsLeft className="size-4" />
            </button>
          )}
        </div>
        <NavLinks collapsed={collapsed} layoutKey="desktop" />
        <UserCard collapsed={collapsed} />
      </motion.aside>

      {/* mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onMobileClose}
              className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm lg:hidden"
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 320, damping: 34 }}
              className="fixed inset-y-0 left-0 z-50 flex w-[290px] max-w-[85vw] flex-col border-r border-line bg-surface shadow-2xl lg:hidden"
              role="dialog"
              aria-modal="true"
              aria-label="Navigation"
            >
              <div className="flex h-16 items-center justify-between border-b border-line px-4">
                <Link href="/dashboard" onClick={onMobileClose} className="flex items-center gap-2">
                  <BrandMark branding={b} className="size-10" />
                  <BrandName branding={b} />
                </Link>
                <button onClick={onMobileClose} aria-label="Close menu" className="grid size-9 place-items-center rounded-lg text-muted hover:bg-surface-2 hover:text-fg">
                  <X className="size-5" />
                </button>
              </div>
              <NavLinks collapsed={false} onNavigate={onMobileClose} layoutKey="mobile" />
              <UserCard collapsed={false} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
