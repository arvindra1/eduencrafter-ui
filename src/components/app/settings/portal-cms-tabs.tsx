"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowRightLeft, FileCode2, History, Image as ImageIcon, LayoutTemplate, Palette, Plus, RotateCcw, Save, Trash2 } from "lucide-react";
import {
  portalCmsApi,
  type CmsPage,
  type MediaAsset,
  type NavLinkItem,
  type PageVersion,
  type RedirectRule,
  type SiteConfigDoc,
} from "@/lib/services-api";
import { Badge, Button, Card, Empty, Field, fmtDateTime, inputCls, Loading, Modal, Notice } from "../kit";

function SurfaceToggle({ surface, onChange }: { surface: "website" | "portal"; onChange: (s: "website" | "portal") => void }) {
  return (
    <div className="mb-4 inline-flex rounded-xl border border-line bg-surface-2/60 p-1">
      {(["website", "portal"] as const).map((s) => (
        <button
          key={s}
          onClick={() => onChange(s)}
          className={`rounded-lg px-3.5 py-1.5 text-xs font-bold capitalize transition ${surface === s ? "bg-brand-gradient text-white shadow" : "text-muted hover:text-fg"}`}
        >
          {s}
        </button>
      ))}
    </div>
  );
}

/* ==================== Theme & Site Config ==================== */

export function CmsThemeTab() {
  const [surface, setSurface] = useState<"website" | "portal">("website");
  const [cfg, setCfg] = useState<SiteConfigDoc | null>(null);
  const [notice, setNotice] = useState<{ kind: "success" | "error"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setCfg(null);
    portalCmsApi.getConfig(surface, "platform").then(setCfg).catch((e) => setNotice({ kind: "error", text: (e as Error).message }));
  }, [surface]);

  async function save() {
    if (!cfg) return;
    setBusy(true);
    try {
      const saved = await portalCmsApi.saveConfig(surface, cfg, "platform");
      setCfg(saved);
      setNotice({ kind: "success", text: `Saved ${surface} configuration (v${saved.version}).` });
    } catch (e) {
      setNotice({ kind: "error", text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <SurfaceToggle surface={surface} onChange={setSurface} />
      {notice && <Notice kind={notice.kind} onClose={() => setNotice(null)}>{notice.text}</Notice>}
      {!cfg ? (
        <Loading />
      ) : (
        <div className="space-y-5">
          <Card className="p-6 space-y-4">
            <div className="flex items-center gap-2 font-display text-lg font-bold"><Palette className="size-5 text-brand" /> Brand & Contact ({surface})</div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Brand Name"><input className={inputCls} value={cfg.brandName} onChange={(e) => setCfg({ ...cfg, brandName: e.target.value })} /></Field>
              <Field label="Custom Domain"><input className={inputCls} value={cfg.customDomain ?? ""} onChange={(e) => setCfg({ ...cfg, customDomain: e.target.value })} placeholder="eduencrafters.com" /></Field>
              <Field label="Tagline"><input className={inputCls} value={cfg.tagline ?? ""} onChange={(e) => setCfg({ ...cfg, tagline: e.target.value })} /></Field>
              <Field label="Default Theme">
                <select className={inputCls} value={cfg.defaultTheme ?? "system"} onChange={(e) => setCfg({ ...cfg, defaultTheme: e.target.value })}>
                  <option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option>
                </select>
              </Field>
              <Field label="Contact Email"><input className={inputCls} value={cfg.contactEmail ?? ""} onChange={(e) => setCfg({ ...cfg, contactEmail: e.target.value })} /></Field>
              <Field label="Contact Phone"><input className={inputCls} value={cfg.contactPhone ?? ""} onChange={(e) => setCfg({ ...cfg, contactPhone: e.target.value })} /></Field>
              <Field label="Heading Font"><input className={inputCls} value={cfg.typography.headingFont} onChange={(e) => setCfg({ ...cfg, typography: { ...cfg.typography, headingFont: e.target.value } })} /></Field>
              <Field label="Border Radius"><input className={inputCls} value={cfg.borderRadius ?? "12px"} onChange={(e) => setCfg({ ...cfg, borderRadius: e.target.value })} /></Field>
            </div>
          </Card>

          <Card className="p-6 space-y-4">
            <div className="font-display text-base font-bold">Light Theme Palette</div>
            <div className="grid gap-3 grid-cols-2 sm:grid-cols-4">
              {(["primary", "secondary", "accent", "background", "surface", "text", "mutedText", "border"] as const).map((k) => (
                <Field key={k} label={k}>
                  <div className="flex gap-2">
                    <input type="color" className="h-10 w-10 cursor-pointer rounded-lg border border-line" value={cfg.lightTheme[k] || "#4F46E5"} onChange={(e) => setCfg({ ...cfg, lightTheme: { ...cfg.lightTheme, [k]: e.target.value } })} />
                    <input className={inputCls} value={cfg.lightTheme[k] ?? ""} onChange={(e) => setCfg({ ...cfg, lightTheme: { ...cfg.lightTheme, [k]: e.target.value } })} />
                  </div>
                </Field>
              ))}
            </div>
          </Card>

          <Card className="p-6 space-y-4">
            <div className="font-display text-base font-bold">Default SEO & Footer</div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="SEO Title"><input className={inputCls} value={cfg.defaultSeo?.title ?? ""} onChange={(e) => setCfg({ ...cfg, defaultSeo: { ...cfg.defaultSeo, title: e.target.value } })} /></Field>
              <Field label="Footer Text"><input className={inputCls} value={cfg.footerText ?? ""} onChange={(e) => setCfg({ ...cfg, footerText: e.target.value })} /></Field>
              <div className="sm:col-span-2"><Field label="SEO Description"><textarea className={inputCls} rows={2} value={cfg.defaultSeo?.description ?? ""} onChange={(e) => setCfg({ ...cfg, defaultSeo: { ...cfg.defaultSeo, description: e.target.value } })} /></Field></div>
            </div>
          </Card>

          <div className="flex justify-end"><Button icon={Save} loading={busy} onClick={save}>Save {surface} config</Button></div>
        </div>
      )}
    </div>
  );
}

/* ==================== Navigation Builder ==================== */

export function CmsNavigationTab() {
  const [surface, setSurface] = useState<"website" | "portal">("website");
  const [location, setLocation] = useState<"header" | "footer" | "sidebar">("header");
  const [items, setItems] = useState<NavLinkItem[]>([]);
  const [ctaLabel, setCtaLabel] = useState("");
  const [ctaHref, setCtaHref] = useState("");
  const [notice, setNotice] = useState<{ kind: "success" | "error"; text: string } | null>(null);

  const load = useCallback(async () => {
    try {
      const r = await portalCmsApi.listNavs(surface, "platform");
      const found = (r.items ?? []).find((n) => n.location === location);
      setItems(found?.items ?? []);
      setCtaLabel(found?.ctaLabel ?? "");
      setCtaHref(found?.ctaHref ?? "");
    } catch (e) {
      setNotice({ kind: "error", text: (e as Error).message });
    }
  }, [surface, location]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <SurfaceToggle surface={surface} onChange={setSurface} />
        <select className={`${inputCls} w-auto`} value={location} onChange={(e) => setLocation(e.target.value as "header" | "footer" | "sidebar")}>
          <option value="header">Header</option><option value="footer">Footer</option><option value="sidebar">Sidebar</option>
        </select>
      </div>
      {notice && <Notice kind={notice.kind} onClose={() => setNotice(null)}>{notice.text}</Notice>}
      <Card className="p-5 space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="CTA Button Label"><input className={inputCls} value={ctaLabel} onChange={(e) => setCtaLabel(e.target.value)} /></Field>
          <Field label="CTA Link URL"><input className={inputCls} value={ctaHref} onChange={(e) => setCtaHref(e.target.value)} /></Field>
        </div>
        <div className="space-y-2">
          {items.map((it, idx) => (
            <div key={it.id} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto_auto] items-center rounded-xl border border-line p-3">
              <input className={inputCls} value={it.label} onChange={(e) => setItems(items.map((x, i) => (i === idx ? { ...x, label: e.target.value } : x)))} />
              <input className={inputCls} value={it.href} onChange={(e) => setItems(items.map((x, i) => (i === idx ? { ...x, href: e.target.value } : x)))} />
              <label className="flex items-center gap-1.5 text-xs"><input type="checkbox" checked={it.visible} onChange={(e) => setItems(items.map((x, i) => (i === idx ? { ...x, visible: e.target.checked } : x)))} />Visible</label>
              <Button size="sm" variant="ghost" icon={Trash2} onClick={() => setItems(items.filter((_, i) => i !== idx))} />
            </div>
          ))}
        </div>
        <div className="flex justify-between">
          <Button variant="secondary" icon={Plus} onClick={() => setItems([...items, { id: `nav_${Date.now()}`, label: "New Link", href: "/", order: items.length + 1, visible: true }])}>Add Link</Button>
          <Button
            icon={Save}
            onClick={async () => {
              try {
                await portalCmsApi.saveNav(surface, location, { items, ctaLabel, ctaHref }, "platform");
                setNotice({ kind: "success", text: `Saved ${surface} ${location} navigation.` });
              } catch (e) {
                setNotice({ kind: "error", text: (e as Error).message });
              }
            }}
          >
            Save Navigation
          </Button>
        </div>
      </Card>
    </div>
  );
}

/* ==================== Pages & Version Rollback ==================== */

export function CmsPagesTab() {
  const [surface, setSurface] = useState<"website" | "portal">("website");
  const [pages, setPages] = useState<CmsPage[]>([]);
  const [editing, setEditing] = useState<{ id?: string; title: string; slug: string; description: string; blocksJson: string } | null>(null);
  const [versions, setVersions] = useState<{ page: CmsPage; items: PageVersion[] } | null>(null);
  const [notice, setNotice] = useState<{ kind: "success" | "error"; text: string } | null>(null);

  const load = useCallback(() => {
    portalCmsApi.listPages(surface, "platform").then((r) => setPages(r.items ?? [])).catch((e) => setNotice({ kind: "error", text: (e as Error).message }));
  }, [surface]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <SurfaceToggle surface={surface} onChange={setSurface} />
        <Button icon={Plus} onClick={() => setEditing({ title: "", slug: "", description: "", blocksJson: JSON.stringify([{ id: "b1", type: "hero", order: 1, visible: true, data: { headline: "New Page" } }], null, 2) })}>
          New Page
        </Button>
      </div>
      {notice && <Notice kind={notice.kind} onClose={() => setNotice(null)}>{notice.text}</Notice>}

      {!pages.length ? (
        <Empty icon={LayoutTemplate} title="No CMS pages yet" />
      ) : (
        <div className="space-y-2">
          {pages.map((p) => (
            <Card key={p.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold">{p.title}</span>
                  <Badge tone={p.status === "published" ? "green" : "muted"}>{p.status}</Badge>
                  <Badge tone="muted">v{p.version}</Badge>
                </div>
                <div className="text-xs text-muted">/{p.slug} · {p.blocks?.length ?? 0} block(s)</div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <Button size="sm" variant="secondary" icon={FileCode2} onClick={() => setEditing({ id: p.id, title: p.title, slug: p.slug, description: p.description ?? "", blocksJson: JSON.stringify(p.blocks ?? [], null, 2) })}>Edit Blocks</Button>
                <Button size="sm" variant="secondary" icon={History} onClick={async () => { const r = await portalCmsApi.listVersions(surface, p.id); setVersions({ page: p, items: r.items ?? [] }); }}>Versions</Button>
                {p.status !== "published" ? (
                  <Button size="sm" onClick={async () => { await portalCmsApi.publishPage(surface, p.id); load(); }}>Publish</Button>
                ) : (
                  <Button size="sm" variant="secondary" onClick={async () => { await portalCmsApi.unpublishPage(surface, p.id); load(); }}>Unpublish</Button>
                )}
                <Button size="sm" variant="ghost" icon={Trash2} onClick={async () => { await portalCmsApi.deletePage(surface, p.id); load(); }} />
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={!!editing}
        onClose={() => setEditing(null)}
        title={editing?.id ? "Edit Page & Blocks" : "Create Page"}
        wide
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button>
            <Button
              onClick={async () => {
                if (!editing) return;
                try {
                  const blocks = JSON.parse(editing.blocksJson);
                  if (editing.id) await portalCmsApi.updatePage(surface, editing.id, { title: editing.title, slug: editing.slug, description: editing.description, blocks, note: "Edited in Portal CMS" });
                  else await portalCmsApi.createPage(surface, { title: editing.title, slug: editing.slug, description: editing.description, blocks }, "platform");
                  setEditing(null); load();
                  setNotice({ kind: "success", text: "Page saved." });
                } catch (e) {
                  setNotice({ kind: "error", text: (e as Error).message });
                }
              }}
            >
              Save Page
            </Button>
          </>
        }
      >
        {editing && (
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Title"><input className={inputCls} value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} /></Field>
              <Field label="Slug"><input className={inputCls} value={editing.slug} onChange={(e) => setEditing({ ...editing, slug: e.target.value })} placeholder="home" /></Field>
            </div>
            <Field label="Description"><input className={inputCls} value={editing.description} onChange={(e) => setEditing({ ...editing, description: e.target.value })} /></Field>
            <Field label="Blocks (JSON)"><textarea className={`${inputCls} font-mono text-xs`} rows={10} value={editing.blocksJson} onChange={(e) => setEditing({ ...editing, blocksJson: e.target.value })} /></Field>
          </div>
        )}
      </Modal>

      <Modal open={!!versions} onClose={() => setVersions(null)} title={`Version History: ${versions?.page.title ?? ""}`}>
        <div className="space-y-2">
          {(versions?.items ?? []).map((v) => (
            <div key={v.id} className="flex items-center justify-between rounded-xl border border-line p-3 text-sm">
              <div>
                <div className="font-bold">Version {v.version} — {v.title}</div>
                <div className="text-xs text-muted">{v.note || "Snapshot"} · {fmtDateTime(v.createdAt)}</div>
              </div>
              <Button size="sm" variant="secondary" icon={RotateCcw} onClick={async () => { await portalCmsApi.rollbackPage(surface, versions!.page.id, v.version); setVersions(null); load(); setNotice({ kind: "success", text: `Rolled back to v${v.version}.` }); }}>Rollback</Button>
            </div>
          ))}
        </div>
      </Modal>
    </div>
  );
}

/* ==================== Redirects & Media Assets ==================== */

export function CmsRedirectsAssetsTab() {
  const [surface, setSurface] = useState<"website" | "portal">("website");
  const [redirects, setRedirects] = useState<RedirectRule[]>([]);
  const [assets, setAssets] = useState<MediaAsset[]>([]);
  const [rd, setRd] = useState({ fromPath: "", toPath: "", statusCode: 301 });
  const [asset, setAsset] = useState({ name: "", category: "logo", url: "", altText: "" });
  const [notice, setNotice] = useState<{ kind: "success" | "error"; text: string } | null>(null);

  const load = useCallback(async () => {
    try {
      const [r, a] = await Promise.all([
        portalCmsApi.listRedirects(surface, "platform"),
        portalCmsApi.listAssets("platform"),
      ]);
      setRedirects(r.items ?? []);
      setAssets(a.items ?? []);
    } catch (e) {
      setNotice({ kind: "error", text: (e as Error).message });
    }
  }, [surface]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-6">
      <SurfaceToggle surface={surface} onChange={setSurface} />
      {notice && <Notice kind={notice.kind} onClose={() => setNotice(null)}>{notice.text}</Notice>}

      <Card className="p-5 space-y-4">
        <div className="flex items-center gap-2 font-display text-base font-bold"><ArrowRightLeft className="size-4 text-brand" /> Redirect Rules</div>
        <div className="grid gap-2 sm:grid-cols-4">
          <input className={inputCls} placeholder="/old-path" value={rd.fromPath} onChange={(e) => setRd({ ...rd, fromPath: e.target.value })} />
          <input className={inputCls} placeholder="/new-path" value={rd.toPath} onChange={(e) => setRd({ ...rd, toPath: e.target.value })} />
          <select className={inputCls} value={rd.statusCode} onChange={(e) => setRd({ ...rd, statusCode: Number(e.target.value) })}>
            <option value={301}>301 Permanent</option><option value={302}>302 Temporary</option>
          </select>
          <Button icon={Plus} onClick={async () => { await portalCmsApi.upsertRedirect(surface, { ...rd, surface, enabled: true }, "platform"); setRd({ fromPath: "", toPath: "", statusCode: 301 }); load(); }}>Add Redirect</Button>
        </div>
        <div className="space-y-1.5">
          {redirects.map((r) => (
            <div key={r.id || r.fromPath} className="flex items-center justify-between rounded-xl border border-line px-3 py-2 text-xs">
              <span><code>{r.fromPath}</code> → <code>{r.toPath}</code> <Badge tone="muted">{r.statusCode}</Badge></span>
              {r.id && <Button size="sm" variant="ghost" icon={Trash2} onClick={async () => { await portalCmsApi.deleteRedirect(surface, r.id!, "platform"); load(); }} />}
            </div>
          ))}
        </div>
      </Card>

      <Card className="p-5 space-y-4">
        <div className="flex items-center gap-2 font-display text-base font-bold"><ImageIcon className="size-4 text-brand" /> Media Asset Registry</div>
        <div className="grid gap-2 sm:grid-cols-4">
          <input className={inputCls} placeholder="Asset name" value={asset.name} onChange={(e) => setAsset({ ...asset, name: e.target.value })} />
          <select className={inputCls} value={asset.category} onChange={(e) => setAsset({ ...asset, category: e.target.value })}>
            {["logo", "favicon", "banner", "hero", "course", "icon", "document"].map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <input className={inputCls} placeholder="https://..." value={asset.url} onChange={(e) => setAsset({ ...asset, url: e.target.value })} />
          <Button icon={Plus} onClick={async () => { await portalCmsApi.createAsset(asset, "platform"); setAsset({ name: "", category: "logo", url: "", altText: "" }); load(); }}>Add Asset</Button>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          {assets.map((a) => (
            <div key={a.id} className="flex items-center justify-between rounded-xl border border-line p-3 text-xs">
              <div className="min-w-0"><div className="font-bold truncate">{a.name} <Badge tone="muted">{a.category}</Badge></div><div className="truncate text-muted">{a.url}</div></div>
              <Button size="sm" variant="ghost" icon={Trash2} onClick={async () => { await portalCmsApi.deleteAsset(a.id, "platform"); load(); }} />
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
