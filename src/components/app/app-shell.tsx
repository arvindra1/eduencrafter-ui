"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { authApi, type SessionInfo } from "@/lib/auth-api";
import { LogoMark } from "../logo";
import { applyBranding } from "../branding";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";
import { SessionContext } from "./session";

const KEY = "ee_sidebar_collapsed";

/** Authenticated layout: checks the session, then renders sidebar + topbar around the page. */
export function AppShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [session, setSession] = useState<SessionInfo | null>(null);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    authApi
      .me()
      .then((s) => {
        if (s.needsOrgSelection) router.replace("/select-org");
        else setSession(s);
      })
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

  // theme colour, favicon, and the last organization (so the sign-in screen can show its branding next time)
  useEffect(() => {
    if (!session) return;
    applyBranding(session.branding, session.user.themeColor);
    try {
      if (session.activeOrg) localStorage.setItem("ee_org_slug", session.activeOrg.slug);
      else localStorage.removeItem("ee_org_slug");
    } catch {}
  }, [session]);

  const refresh = useCallback(async () => {
    setSession(await authApi.me());
  }, []);
  const switchOrg = useCallback(
    async (orgId: string) => {
      setSession(await authApi.switchOrg(orgId));
      router.push("/dashboard");
    },
    [router],
  );

  const toggle = () =>
    setCollapsed((c) => {
      try {
        localStorage.setItem(KEY, c ? "0" : "1");
      } catch {}
      return !c;
    });

  if (!session)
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
    <SessionContext.Provider value={{ session, refresh, switchOrg, setSession }}>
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
