"use client";

import { config } from "@/lib/config";
import type { Branding } from "@/lib/auth-api";
import { LogoMark, Wordmark } from "./logo";

/** Theme colours an organization can set as default (LMS Settings) and a user can pick for themselves. */
export const THEME_COLORS = [
  { key: "cyan", label: "Cyan", swatch: "#06b6d4" },
  { key: "green", label: "Green", swatch: "#10b981" },
  { key: "purple", label: "Purple", swatch: "#8b5cf6" },
  { key: "orange", label: "Orange", swatch: "#f97316" },
  { key: "blue", label: "Blue", swatch: "#0a63d4" },
] as const;

export const assetUrl = (path?: string) => (path ? `${config.apiBase}${path}` : undefined);

/** Applies the theme colour (personal choice first, then the organization default) and the favicon. */
export function applyBranding(b?: Branding | null, personalColor?: string) {
  if (typeof document === "undefined") return;
  const color = personalColor || b?.themeColor || "blue";
  document.documentElement.dataset.accent = color;
  let link = document.getElementById("brand-favicon") as HTMLLinkElement | null;
  const href = assetUrl(b?.faviconUrl);
  if (href) {
    if (!link) {
      link = document.createElement("link");
      link.id = "brand-favicon";
      link.rel = "icon";
      document.head.appendChild(link);
    }
    link.href = href;
  } else link?.remove();
}

/** Organization logo, or the built-in mark when none is uploaded. */
export function BrandMark({ branding, className = "size-10" }: { branding?: Branding | null; className?: string }) {
  const src = assetUrl(branding?.logoUrl);
  if (!src) return <LogoMark className={className} />;
  return (
    <span className={`relative inline-block shrink-0 overflow-hidden rounded-xl ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- user-uploaded logo served by the API */}
      <img src={src} alt="" className="size-full object-contain" />
    </span>
  );
}

/** Product name: part 1 in the normal text colour, part 2 in the theme colour. */
export function BrandName({ branding, tagline = false, className = "" }: { branding?: Branding | null; tagline?: boolean; className?: string }) {
  const p1 = branding?.namePart1 ?? "";
  const p2 = branding?.namePart2 ?? "";
  if (!p1 && !p2) return <Wordmark tagline={tagline} className={className} />;
  return (
    <span className={`flex min-w-0 flex-col leading-none ${className}`}>
      <span className="truncate font-display text-xl font-extrabold tracking-tight">
        {p1 && <span className="text-fg">{p1}</span>}
        {p2 && <span className="text-brand">{p2}</span>}
      </span>
    </span>
  );
}

export const productName = (b?: Branding | null) => (b && (b.namePart1 || b.namePart2) ? `${b.namePart1}${b.namePart2}` : "EduEncrafters");
