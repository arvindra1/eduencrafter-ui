"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ImageUp, Palette, Save, Trash2, Type } from "lucide-react";
import { adminApi, type BrandingInfo } from "@/lib/admin-api";
import { ApiError } from "@/lib/auth-api";
import { BrandMark, BrandName, THEME_COLORS, assetUrl } from "../../branding";
import { LogoMark } from "../../logo";
import { Button, Card, Field, inputCls, Loading, Notice } from "../kit";
import { useSession } from "../session";

const MAX_LOGO = 2 * 1024 * 1024;
const MAX_ICO = 512 * 1024;

/** Reads a PNG's pixel size in the browser so mistakes are caught before uploading. */
function pngSize(file: File): Promise<{ w: number; h: number }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      resolve({ w: img.naturalWidth, h: img.naturalHeight });
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      reject(new Error("This PNG file can't be read"));
      URL.revokeObjectURL(url);
    };
    img.src = url;
  });
}

function Section({ icon: Icon, title, sub, children }: { icon: React.ElementType; title: string; sub: string; children: React.ReactNode }) {
  return (
    <Card className="p-6">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-brand/10 text-brand"><Icon className="size-5" /></span>
        <div>
          <h3 className="font-display text-lg font-bold">{title}</h3>
          <p className="mt-0.5 text-sm text-muted">{sub}</p>
        </div>
      </div>
      <div className="mt-5">{children}</div>
    </Card>
  );
}

/**
 * LMS Settings: logo, favicon, product name and default theme colour of one organization.
 * For the Public organization these are the platform defaults (sign-in screen and every organization without its own).
 */
export function BrandingEditor({ orgId, orgName }: { orgId: string; orgName: string }) {
  const { session, refresh } = useSession();
  const [info, setInfo] = useState<BrandingInfo | null>(null);
  const [f, setF] = useState({ namePart1: "", namePart2: "", themeColor: "" });
  const [flash, setFlash] = useState<{ kind: "success" | "error"; text: string } | null>(null);
  const [err, setErr] = useState<{ field?: string; msg: string } | null>(null);
  const [busy, setBusy] = useState<"" | "save" | "logo" | "favicon">("");
  const logoInput = useRef<HTMLInputElement>(null);
  const icoInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let live = true;
    adminApi
      .branding(orgId)
      .then((b) => {
        if (!live) return;
        setInfo(b);
        setF({ namePart1: b.own.namePart1, namePart2: b.own.namePart2, themeColor: b.own.themeColor });
      })
      .catch((e) => live && setFlash({ kind: "error", text: (e as ApiError).message }));
    return () => {
      live = false;
    };
  }, [orgId]);

  // what members of this organization see right now affects the current session too
  const affectsMe = session.activeOrg?.id === orgId || (session.isSuperAdmin && info?.isPlatform);
  const after = async (b: BrandingInfo, text: string) => {
    setInfo(b);
    setFlash({ kind: "success", text });
    if (affectsMe) await refresh().catch(() => {});
  };

  async function upload(kind: "logo" | "favicon", file: File) {
    setErr(null);
    setFlash(null);
    try {
      if (kind === "logo") {
        if (file.type !== "image/png" && !file.name.toLowerCase().endsWith(".png")) throw new ApiError("Upload a PNG file", 400, "logo");
        if (file.size > MAX_LOGO) throw new ApiError("The logo must be 2 MB or smaller", 400, "logo");
        const { w, h } = await pngSize(file).catch((e: Error) => {
          throw new ApiError(e.message, 400, "logo");
        });
        if (w !== h) throw new ApiError(`The logo must be square (this one is ${w}×${h}px)`, 400, "logo");
        if (w < 256) throw new ApiError(`The logo must be at least 256×256px (this one is ${w}×${h}px)`, 400, "logo");
      } else {
        if (!file.name.toLowerCase().endsWith(".ico")) throw new ApiError("Upload an .ico file", 400, "favicon");
        if (file.size > MAX_ICO) throw new ApiError("The favicon must be 512 KB or smaller", 400, "favicon");
      }
      setBusy(kind);
      const b = kind === "logo" ? await adminApi.uploadLogo(orgId, file) : await adminApi.uploadFavicon(orgId, file);
      await after(b, kind === "logo" ? "Logo updated." : "Favicon updated.");
    } catch (e) {
      const a = e as ApiError;
      setErr({ field: a.field ?? kind, msg: a.message });
    } finally {
      setBusy("");
    }
  }

  async function remove(kind: "logo" | "favicon") {
    setBusy(kind);
    setErr(null);
    try {
      await after(await adminApi.removeAsset(orgId, kind), kind === "logo" ? "Logo removed." : "Favicon removed.");
    } catch (e) {
      setFlash({ kind: "error", text: (e as ApiError).message });
    } finally {
      setBusy("");
    }
  }

  async function save() {
    setBusy("save");
    setErr(null);
    try {
      await after(await adminApi.saveBranding(orgId, f), "Product name and theme colour saved.");
    } catch (e) {
      const a = e as ApiError;
      setErr({ field: a.field, msg: a.message });
    } finally {
      setBusy("");
    }
  }

  if (!info) return flash ? <Notice kind="error">{flash.text}</Notice> : <Loading />;
  const platform = info.isPlatform;
  const fe = (k: string) => (err?.field === k ? err.msg : undefined);
  // preview: draft name and colour, current images (own first, then inherited)
  const preview = { ...info.effective, namePart1: f.namePart1, namePart2: f.namePart2, logoUrl: info.own.logoUrl ?? info.effective.logoUrl };
  const shownColor = f.themeColor || (platform ? "blue" : info.effective.themeColor);
  const inheritedColor = platform ? "blue" : info.own.themeColor ? undefined : info.effective.themeColor;

  return (
    <div className="space-y-5">
      {flash && <Notice kind={flash.kind} onClose={() => setFlash(null)}>{flash.text}</Notice>}
      {!platform && <Notice kind="info">Anything left empty uses the platform default set by the super administrator in Portal Settings.</Notice>}

      <div className="grid gap-5 lg:grid-cols-2">
        <Section icon={ImageUp} title="Company Logo" sub="PNG only, transparent background recommended. Square, at least 256×256px, max 2 MB. Replaces the logo in the sidebar and on the sign-in screen for every user.">
          <div className="flex items-center gap-5">
            <div className="grid size-24 shrink-0 place-items-center rounded-2xl border border-dashed border-line bg-[repeating-conic-gradient(var(--surface-2)_0_25%,transparent_0_50%)] bg-[length:16px_16px] p-2">
              {info.own.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element -- uploaded logo
                <img src={assetUrl(info.own.logoUrl)} alt={`${orgName} logo`} className="size-full object-contain" />
              ) : (
                <BrandMark branding={info.effective} className="size-16 opacity-60" />
              )}
            </div>
            <div className="space-y-2">
              <div className="text-sm font-semibold">Logo</div>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" icon={ImageUp} loading={busy === "logo"} onClick={() => logoInput.current?.click()}>Upload PNG</Button>
                {info.own.hasLogo && <Button size="sm" variant="secondary" icon={Trash2} onClick={() => remove("logo")}>Remove</Button>}
              </div>
              {!info.own.hasLogo && <div className="text-xs text-muted">{info.effective.logoUrl ? "Using the platform logo" : "Using the built-in logo"}</div>}
            </div>
          </div>
          {fe("logo") && <p className="mt-3 text-sm text-red-500">{fe("logo")}</p>}
          <input ref={logoInput} type="file" accept="image/png,.png" hidden onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ""; if (file) upload("logo", file); }} />
        </Section>

        <Section icon={ImageUp} title="Company Favicon" sub=".ICO only, 32×32px recommended, max 512 KB. Shown as the browser tab icon.">
          <div className="flex items-center gap-5">
            <div className="grid size-24 shrink-0 place-items-center rounded-2xl border border-dashed border-line bg-surface-2/50">
              {info.own.faviconUrl ? (
                // eslint-disable-next-line @next/next/no-img-element -- uploaded favicon
                <img src={assetUrl(info.own.faviconUrl)} alt={`${orgName} favicon`} className="size-8" />
              ) : (
                <LogoMark className="size-8 opacity-60" />
              )}
            </div>
            <div className="space-y-2">
              <div className="text-sm font-semibold">Favicon</div>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" icon={ImageUp} loading={busy === "favicon"} onClick={() => icoInput.current?.click()}>Upload .ico</Button>
                {info.own.hasFavicon && <Button size="sm" variant="secondary" icon={Trash2} onClick={() => remove("favicon")}>Remove</Button>}
              </div>
              {!info.own.hasFavicon && <div className="text-xs text-muted">{info.effective.faviconUrl ? "Using the platform favicon" : "Using the built-in favicon"}</div>}
            </div>
          </div>
          {fe("favicon") && <p className="mt-3 text-sm text-red-500">{fe("favicon")}</p>}
          <input ref={icoInput} type="file" accept=".ico,image/x-icon,image/vnd.microsoft.icon" hidden onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ""; if (file) upload("favicon", file); }} />
        </Section>
      </div>

      <Section icon={Type} title="Product Name" sub="Split into two parts and shown everywhere the product name appears (sidebar, sign-in screen). Leave either part blank to put the whole name in the other one. Part 1 uses the normal text colour; Part 2 always follows the theme colour below.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name — Part 1" error={fe("namePart1")}>
            <input className={inputCls} value={f.namePart1} maxLength={24} onChange={(e) => setF({ ...f, namePart1: e.target.value })} placeholder="e.g. COREDGE" />
          </Field>
          <Field label="Name — Part 2" error={fe("namePart2")}>
            <input className={inputCls} value={f.namePart2} maxLength={24} onChange={(e) => setF({ ...f, namePart2: e.target.value })} placeholder="e.g. Xterm" />
          </Field>
        </div>
        <div className="mt-4 text-xs font-semibold text-muted">Preview</div>
        <div className="mt-2 flex items-center gap-3 rounded-2xl border border-line bg-surface-2/40 p-4">
          <BrandMark branding={preview} className="size-10" />
          <PreviewName p1={f.namePart1} p2={f.namePart2} color={shownColor} fallback={!f.namePart1 && !f.namePart2 ? info.effective : null} />
        </div>
      </Section>

      <Section icon={Palette} title="Default Theme Colour" sub="The accent colour every user sees until they pick their own from their profile menu. A personal choice always overrides this default.">
        <div className="flex flex-wrap gap-3" role="radiogroup" aria-label="Default theme colour">
          {!platform && (
            <button role="radio" aria-checked={f.themeColor === ""} onClick={() => setF({ ...f, themeColor: "" })} className={`flex items-center gap-2 rounded-2xl border px-4 py-3 text-sm font-semibold transition-colors ${f.themeColor === "" ? "border-brand bg-brand/8" : "border-line hover:border-brand/40"}`}>
              <span className="size-5 rounded-full" style={{ background: THEME_COLORS.find((c) => c.key === (inheritedColor ?? "blue"))?.swatch }} />
              Platform default
            </button>
          )}
          {THEME_COLORS.map((c) => {
            const on = f.themeColor === c.key || (platform && !f.themeColor && c.key === "blue");
            return (
              <button key={c.key} role="radio" aria-checked={on} onClick={() => setF({ ...f, themeColor: c.key })} className={`flex items-center gap-2 rounded-2xl border px-4 py-3 text-sm font-semibold transition-colors ${on ? "border-brand bg-brand/8" : "border-line hover:border-brand/40"}`}>
                <span className="grid size-5 place-items-center rounded-full" style={{ background: c.swatch }}>{on && <Check className="size-3 text-white" />}</span>
                {c.label}
              </button>
            );
          })}
        </div>
        {fe("themeColor") && <p className="mt-3 text-sm text-red-500">{fe("themeColor")}</p>}
      </Section>

      <div className="flex justify-end">
        <Button icon={Save} loading={busy === "save"} onClick={save}>Save name & colour</Button>
      </div>
    </div>
  );
}

/** Product name preview in the chosen colour (independent of the page's current colour). */
function PreviewName({ p1, p2, color, fallback }: { p1: string; p2: string; color: string; fallback: BrandingInfo["effective"] | null }) {
  if (fallback) return <BrandName branding={fallback} />;
  const swatch = THEME_COLORS.find((c) => c.key === color)?.swatch;
  return (
    <span className="font-display text-xl font-extrabold tracking-tight">
      {p1 && <span className="text-fg">{p1}</span>}
      {p2 && <span style={{ color: swatch }}>{p2}</span>}
    </span>
  );
}
