"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { authApi, type User } from "@/lib/auth-api";
import { LogoMark } from "../logo";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";
import { SessionContext } from "./session";

const KEY = "ee_sidebar_collapsed";

/** Authenticated layout: checks the session, then renders sidebar + topbar around the page. */
export function AppShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<User | null>(null);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    authApi
      .me()
      .then((r) => setUser(r.user))
      .catch(() => router.replace("/login"));
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setCollapsed(localStorage.getItem(KEY) === "1");
    } catch {}
  }, [router]);

  // close the drawer on navigation and on Escape
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setMobileOpen(false), [pathname]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMobileOpen(false);
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileOpen]);

  const toggle = () =>
    setCollapsed((c) => {
      try {
        localStorage.setItem(KEY, c ? "0" : "1");
      } catch {}
      return !c;
    });

  if (!user)
    return (
      <div className="grid min-h-dvh place-items-center">
        <div className="flex flex-col items-center gap-4">
          <div className="relative">
            <span className="absolute inset-0 animate-pulse-ring rounded-full bg-brand/30" />
            <LogoMark className="relative size-14" />
          </div>
          <Loader2 className="size-5 animate-spin text-brand" />
        </div>
      </div>
    );

  return (
    <SessionContext.Provider value={user}>
      <div className="flex min-h-dvh">
        <Sidebar collapsed={collapsed} onToggle={toggle} mobileOpen={mobileOpen} onMobileClose={() => setMobileOpen(false)} />
        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar collapsed={collapsed} onExpand={toggle} onOpenMobile={() => setMobileOpen(true)} />
          <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
        </div>
      </div>
    </SessionContext.Provider>
  );
}
