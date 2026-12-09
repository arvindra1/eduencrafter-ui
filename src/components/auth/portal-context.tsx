"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { authApi, type PublicPortal } from "@/lib/auth-api";
import { applyBranding } from "../branding";

const PortalContext = createContext<PublicPortal | null>(null);

/** Public portal info (branding, sign-up rules, announcement) for the sign-in screens. null while loading. */
export const usePortal = () => useContext(PortalContext);

/**
 * Loads the portal info once. The organization whose branding is shown comes from ?org=slug
 * (shareable sign-in links) or the last organization used on this device.
 */
export function PortalProvider({ children }: { children: React.ReactNode }) {
  const [portal, setPortal] = useState<PublicPortal | null>(null);
  useEffect(() => {
    let slug = "";
    try {
      slug = new URLSearchParams(window.location.search).get("org") ?? "";
      if (slug) localStorage.setItem("ee_org_slug", slug);
      else slug = localStorage.getItem("ee_org_slug") ?? "";
    } catch {}
    authApi
      .portal(slug || undefined)
      .then((p) => {
        setPortal(p);
        applyBranding(p.branding);
      })
      .catch(() => {});
  }, []);
  return <PortalContext.Provider value={portal}>{children}</PortalContext.Provider>;
}
