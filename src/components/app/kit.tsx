"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, ArrowDown, ArrowUp, ArrowUpDown, CheckCircle2, ChevronLeft, ChevronRight, Copy, Loader2, MoreHorizontal, Search, X } from "lucide-react";
import type { Paged } from "@/lib/admin-api";

export function PageHeader({ title, sub, actions, icon: Icon }: { title: string; sub?: string; actions?: React.ReactNode; icon?: React.ElementType }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex items-center gap-3">
        {Icon && (
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-brand-gradient text-white shadow-lg">
            <Icon className="size-6" />
          </span>
        )}
        <div>
          <h2 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">{title}</h2>
          {sub && <p className="mt-0.5 text-sm text-muted">{sub}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`rounded-3xl border border-line bg-surface ${className}`}>{children}</div>;
}

type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "ghost" | "danger"; loading?: boolean; icon?: React.ElementType; size?: "sm" | "md" };
export function Button({ variant = "primary", loading, icon: Icon, size = "md", children, className = "", ...rest }: BtnProps) {
  const v = {
    primary: "bg-brand-gradient text-white shadow-[0_10px_24px_-12px_rgb(var(--glow)/0.8)] hover:-translate-y-0.5",
    secondary: "border border-line bg-surface hover:border-brand/40",
    ghost: "text-muted hover:bg-surface-2 hover:text-fg",
    danger: "bg-red-500 text-white hover:bg-red-600",
  }[variant];
  const sz = size === "sm" ? "px-3 py-1.5 text-xs" : "px-4 py-2.5 text-sm";
  return (
    <button {...rest} disabled={loading || rest.disabled} className={`inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-all disabled:pointer-events-none disabled:opacity-60 ${sz} ${v} ${className}`}>
      {loading ? <Loader2 className="size-4 animate-spin" /> : Icon && <Icon className="size-4" />}
      {children}
    </button>
  );
}

export function Badge({ children, tone = "brand" }: { children: React.ReactNode; tone?: "brand" | "accent" | "green" | "red" | "muted" }) {
  const t = {
    brand: "bg-brand/10 text-brand",
    accent: "bg-accent/12 text-accent",
    green: "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400",
    red: "bg-red-500/10 text-red-600 dark:text-red-400",
    muted: "bg-surface-2 text-muted",
  }[tone];
  return <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${t}`}>{children}</span>;
}

export function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <label className="relative block w-full sm:max-w-xs">
      <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="w-full rounded-xl border border-line bg-surface py-2.5 pl-10 pr-3 text-sm outline-none focus:border-brand/50 focus:ring-4 focus:ring-brand/10" />
    </label>
  );
}

export function Modal({ open, onClose, title, sub, children, footer, wide }: { open: boolean; onClose: () => void; title: string; sub?: string; children: React.ReactNode; footer?: React.ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[60] grid place-items-center p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={{ opacity: 0, y: 20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ type: "spring", stiffness: 320, damping: 28 }}
            className={`relative flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-3xl border border-line bg-surface shadow-2xl ${wide ? "max-w-2xl" : "max-w-lg"}`}
          >
            <div className="flex items-start justify-between gap-4 border-b border-line p-5">
              <div>
                <h3 className="font-display text-lg font-extrabold">{title}</h3>
                {sub && <p className="mt-0.5 text-sm text-muted">{sub}</p>}
              </div>
              <button onClick={onClose} aria-label="Close" className="grid size-8 place-items-center rounded-lg text-muted hover:bg-surface-2 hover:text-fg">
                <X className="size-4" />
              </button>
            </div>
            <div className="overflow-y-auto p-5">{children}</div>
            {footer && <div className="flex justify-end gap-2 border-t border-line p-4">{footer}</div>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function Confirm({ open, onClose, onConfirm, title, message, confirmLabel = "Confirm", danger, loading }: { open: boolean; onClose: () => void; onConfirm: () => void; title: string; message: React.ReactNode; confirmLabel?: string; danger?: boolean; loading?: boolean }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button variant={danger ? "danger" : "primary"} loading={loading} onClick={onConfirm}>{confirmLabel}</Button>
        </>
      }
    >
      <div className="flex gap-3 text-sm text-muted">
        {danger && <AlertTriangle className="mt-0.5 size-5 shrink-0 text-red-500" />}
        <div>{message}</div>
      </div>
    </Modal>
  );
}

export function Field({ label, error, children, hint }: { label: string; error?: string; children: React.ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold text-muted">{label}</span>
      {children}
      {error ? <span className="mt-1 block text-xs text-red-500">{error}</span> : hint ? <span className="mt-1 block text-xs text-muted">{hint}</span> : null}
    </label>
  );
}

export const inputCls = "w-full rounded-xl border border-line bg-bg/70 px-3.5 py-2.5 text-sm outline-none transition focus:border-brand/60 focus:ring-4 focus:ring-brand/10";

/** Toggle chips for picking several options (roles, groups, permissions). */
export function ChipPicker<T extends { id: string; label: string; disabled?: boolean; hint?: string }>({ options, value, onChange, empty }: { options: T[]; value: string[]; onChange: (v: string[]) => void; empty?: string }) {
  if (options.length === 0) return <p className="text-sm text-muted">{empty ?? "Nothing to choose from yet."}</p>;
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => {
        const on = value.includes(o.id);
        return (
          <button
            key={o.id}
            type="button"
            title={o.hint}
            disabled={o.disabled}
            onClick={() => onChange(on ? value.filter((x) => x !== o.id) : [...value, o.id])}
            className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-all disabled:cursor-not-allowed disabled:opacity-40 ${on ? "border-transparent bg-brand-gradient text-white shadow" : "border-line hover:border-brand/40"}`}
          >
            {on && "✓ "}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/** Inline success/info/error banner. */
export function Notice({ kind = "success", children, onClose }: { kind?: "success" | "error" | "info"; children: React.ReactNode; onClose?: () => void }) {
  const c = { success: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300", error: "border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400", info: "border-brand/30 bg-brand/8 text-fg" }[kind];
  return (
    <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className={`mb-4 flex items-start gap-2 rounded-2xl border px-4 py-3 text-sm ${c}`}>
      {kind === "error" ? <AlertTriangle className="mt-0.5 size-4 shrink-0" /> : <CheckCircle2 className="mt-0.5 size-4 shrink-0" />}
      <div className="flex-1">{children}</div>
      {onClose && (
        <button onClick={onClose} aria-label="Dismiss" className="opacity-60 hover:opacity-100">
          <X className="size-4" />
        </button>
      )}
    </motion.div>
  );
}

/** Shows a temporary password when the welcome email could not be sent. */
export function TempPassword({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <span className="mt-2 flex items-center gap-2">
      <code className="rounded-lg bg-surface px-2 py-1 font-mono text-sm font-bold text-fg">{value}</code>
      <button
        onClick={() => {
          navigator.clipboard?.writeText(value);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        }}
        className="inline-flex items-center gap-1 text-xs font-semibold underline"
      >
        <Copy className="size-3.5" /> {copied ? "Copied" : "Copy"}
      </button>
    </span>
  );
}

export function Empty({ icon: Icon, title, sub, action }: { icon: React.ElementType; title: string; sub?: string; action?: React.ReactNode }) {
  return (
    <div className="grid place-items-center rounded-3xl border border-dashed border-line px-6 py-14 text-center">
      <span className="grid size-14 place-items-center rounded-2xl bg-brand/10 text-brand">
        <Icon className="size-7" />
      </span>
      <h3 className="mt-4 font-display text-lg font-bold">{title}</h3>
      {sub && <p className="mt-1 max-w-sm text-sm text-muted">{sub}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Loading() {
  return (
    <div className="grid h-64 place-items-center">
      <Loader2 className="size-7 animate-spin text-brand" />
    </div>
  );
}

export const fmtDate = (iso?: string) => (iso ? new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—");
export const fmtDateTime = (iso?: string) => (iso ? new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "—");

/* ---------------- lists: paging, tables, filters ---------------- */

export type PageState = { page: number; limit: number; sort: string; search: string };

/**
 * Loads one page from a list endpoint. Search is debounced; changing search, sort, limit or any
 * value in `deps` goes back to page 1. Call `reload()` after a change.
 */
export function usePaged<T>(fetcher: (q: PageState) => Promise<Paged<T>>, opts: { sort?: string; limit?: number; deps?: unknown[] } = {}) {
  const [page, setPage] = useState(1);
  const [limit, setLimitState] = useState(opts.limit ?? 10);
  const [sort, setSortState] = useState(opts.sort ?? "");
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [data, setData] = useState<Paged<T> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [nonce, setNonce] = useState(0);
  const ref = useRef(fetcher);
  useEffect(() => {
    ref.current = fetcher;
  });
  const depKey = JSON.stringify(opts.deps ?? []);
  const [seenKey, setSeenKey] = useState(depKey);
  if (seenKey !== depKey) {
    // filters changed: start again from the first page
    setSeenKey(depKey);
    setPage(1);
  }

  useEffect(() => {
    const t = setTimeout(() => {
      setQuery(search.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    let live = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loading flag for the request below
    setLoading(true);
    ref
      .current({ page, limit, sort, search: query })
      .then((d) => {
        if (!live) return;
        if (d.items.length === 0 && d.page > 1 && d.pages > 0) setPage(d.pages); // the last row on a page was removed
        else {
          setData(d);
          setError("");
        }
      })
      .catch((e) => live && setError((e as Error).message))
      .finally(() => live && setLoading(false));
    return () => {
      live = false;
    };
  }, [page, limit, sort, query, depKey, nonce]);

  return {
    data,
    rows: data?.items ?? [],
    loading,
    error,
    page,
    setPage,
    limit,
    setLimit: (n: number) => {
      setLimitState(n);
      setPage(1);
    },
    sort,
    setSort: (s: string) => {
      setSortState(s);
      setPage(1);
    },
    search,
    setSearch,
    reload: useCallback(() => setNonce((n) => n + 1), []),
  };
}

export type Column<T> = { key: string; label: React.ReactNode; sort?: string; className?: string; render: (row: T) => React.ReactNode };

/** Sortable table with loading and empty states. Click a sortable header to sort; click again to reverse. */
export function DataTable<T>({
  cols,
  rows,
  rowKey,
  sort,
  onSort,
  loading,
  empty,
  minWidth = 760,
  onRowClick,
}: {
  cols: Column<T>[];
  rows: T[];
  rowKey: (r: T) => string;
  sort?: string;
  onSort?: (s: string) => void;
  loading?: boolean;
  empty?: React.ReactNode;
  minWidth?: number;
  onRowClick?: (r: T) => void;
}) {
  const dir = sort?.startsWith("-") ? "desc" : "asc";
  const sortKey = sort?.replace(/^-/, "");
  return (
    <Card className="relative overflow-hidden">
      {loading && <div className="absolute inset-x-0 top-0 z-10 h-0.5 overflow-hidden bg-brand/10"><div className="h-full w-1/3 animate-[loadbar_1s_ease-in-out_infinite] bg-brand" /></div>}
      <div className="overflow-x-auto">
        <table className="w-full text-sm" style={{ minWidth }}>
          <thead>
            <tr className="border-b border-line bg-surface-2/50 text-left text-xs font-semibold uppercase tracking-wider text-muted">
              {cols.map((c) => (
                <th key={c.key} className={`px-5 py-3 ${c.className ?? ""}`} aria-sort={c.sort && sortKey === c.sort ? (dir === "asc" ? "ascending" : "descending") : undefined}>
                  {c.sort && onSort ? (
                    <button type="button" onClick={() => onSort(sortKey === c.sort && dir === "asc" ? `-${c.sort}` : c.sort!)} className={`inline-flex items-center gap-1 uppercase hover:text-fg ${sortKey === c.sort ? "text-fg" : ""}`}>
                      {c.label}
                      {sortKey === c.sort ? dir === "asc" ? <ArrowUp className="size-3.5" /> : <ArrowDown className="size-3.5" /> : <ArrowUpDown className="size-3.5 opacity-40" />}
                    </button>
                  ) : (
                    c.label
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className={loading && rows.length ? "opacity-60 transition-opacity" : "transition-opacity"}>
            {rows.map((r) => (
              <tr key={rowKey(r)} onClick={onRowClick ? () => onRowClick(r) : undefined} className={`border-b border-line last:border-0 hover:bg-surface-2/40 ${onRowClick ? "cursor-pointer" : ""}`}>
                {cols.map((c) => (
                  <td key={c.key} className={`px-5 py-3 align-middle ${c.className ?? ""}`}>{c.render(r)}</td>
                ))}
              </tr>
            ))}
            {!rows.length && (
              <tr>
                <td colSpan={cols.length} className="px-5 py-14 text-center text-sm text-muted">
                  {loading ? <Loader2 className="mx-auto size-6 animate-spin text-brand" /> : empty ?? "Nothing here yet."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

/** "Showing 11–20 of 57" + page buttons + rows-per-page. */
export function Pagination({ page, pages, total, limit, onPage, onLimit }: { page: number; pages: number; total: number; limit: number; onPage: (p: number) => void; onLimit?: (n: number) => void }) {
  if (total === 0) return null;
  const from = (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);
  const nums: (number | "…")[] = [];
  for (let p = 1; p <= pages; p++) {
    if (p === 1 || p === pages || Math.abs(p - page) <= 1) nums.push(p);
    else if (nums[nums.length - 1] !== "…") nums.push("…");
  }
  const btn = "grid h-8 min-w-8 place-items-center rounded-lg px-2 text-xs font-semibold transition-colors disabled:pointer-events-none disabled:opacity-40";
  return (
    <div className="mt-3 flex flex-col items-center justify-between gap-3 text-xs text-muted sm:flex-row">
      <div className="flex items-center gap-3">
        <span>
          Showing <b className="text-fg">{from}–{to}</b> of <b className="text-fg">{total}</b>
        </span>
        {onLimit && (
          <label className="flex items-center gap-1.5">
            <span className="sr-only sm:not-sr-only">Rows</span>
            <select value={limit} onChange={(e) => onLimit(Number(e.target.value))} className="rounded-lg border border-line bg-surface px-2 py-1 text-xs outline-none" aria-label="Rows per page">
              {[10, 20, 50, 100].map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
          </label>
        )}
      </div>
      {pages > 1 && (
        <nav className="flex items-center gap-1" aria-label="Pages">
          <button className={`${btn} hover:bg-surface-2`} disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Previous page"><ChevronLeft className="size-4" /></button>
          {nums.map((n, i) =>
            n === "…" ? (
              <span key={`e${i}`} className="px-1">…</span>
            ) : (
              <button key={n} onClick={() => onPage(n)} aria-current={n === page ? "page" : undefined} className={`${btn} ${n === page ? "bg-brand-gradient text-white" : "hover:bg-surface-2"}`}>
                {n}
              </button>
            ),
          )}
          <button className={`${btn} hover:bg-surface-2`} disabled={page >= pages} onClick={() => onPage(page + 1)} aria-label="Next page"><ChevronRight className="size-4" /></button>
        </nav>
      )}
    </div>
  );
}

export function Select({ value, onChange, options, label, className = "" }: { value: string; onChange: (v: string) => void; options: { value: string; label: string }[]; label: string; className?: string }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} aria-label={label} className={`${inputCls} bg-surface sm:w-auto sm:min-w-44 ${className}`}>
      {options.map((o) => (
        <option key={o.value} value={o.value}>{o.label}</option>
      ))}
    </select>
  );
}

export function Toolbar({ children }: { children: React.ReactNode }) {
  return <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">{children}</div>;
}

export type TabDef = { key: string; label: string; icon?: React.ElementType; count?: number };

/** Underlined tabs with a sliding indicator; scrolls sideways on small screens. */
export function Tabs({ tabs, value, onChange, id }: { tabs: TabDef[]; value: string; onChange: (k: string) => void; id: string }) {
  return (
    <div role="tablist" className="mb-6 flex gap-1 overflow-x-auto border-b border-line [scrollbar-width:none]">
      {tabs.map((t) => {
        const on = t.key === value;
        return (
          <button key={t.key} role="tab" aria-selected={on} onClick={() => onChange(t.key)} className={`relative flex shrink-0 items-center gap-2 px-4 pb-3 pt-1 text-sm font-semibold transition-colors ${on ? "text-brand" : "text-muted hover:text-fg"}`}>
            {t.icon && <t.icon className="size-4" />}
            {t.label}
            {t.count !== undefined && <span className={`rounded-full px-1.5 text-[10px] ${on ? "bg-brand/12" : "bg-surface-2"}`}>{t.count}</span>}
            {on && <motion.span layoutId={`tab-${id}`} className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-brand" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
          </button>
        );
      })}
    </div>
  );
}

export type RowAction = { label: string; icon: React.ElementType; onClick: () => void; danger?: boolean; hidden?: boolean };

/** "⋯" button with a floating menu that is never clipped by the table's scroll container. */
export function RowActions({ actions, label }: { actions: RowAction[]; label: string }) {
  const [pos, setPos] = useState<{ top: number; right: number } | null>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const shown = actions.filter((a) => !a.hidden);
  useEffect(() => {
    if (!pos) return;
    const close = () => setPos(null);
    const onDown = (e: MouseEvent) => !(e.target as HTMLElement).closest("[data-row-menu]") && close();
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    document.addEventListener("mousedown", onDown);
    return () => {
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
      document.removeEventListener("mousedown", onDown);
    };
  }, [pos]);
  if (!shown.length) return null;
  return (
    <>
      <button
        ref={btn}
        aria-label={label}
        aria-haspopup="menu"
        onClick={(e) => {
          e.stopPropagation();
          if (pos) return setPos(null);
          const r = btn.current!.getBoundingClientRect();
          const h = shown.length * 38 + 14;
          setPos({ top: r.bottom + h + 8 > window.innerHeight ? r.top - h - 4 : r.bottom + 4, right: window.innerWidth - r.right });
        }}
        className="grid size-8 place-items-center rounded-lg text-muted hover:bg-surface-2 hover:text-fg"
      >
        <MoreHorizontal className="size-4" />
      </button>
      <AnimatePresence>
        {pos && (
          <motion.div
            data-row-menu
            role="menu"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.12 }}
            style={{ top: pos.top, right: pos.right }}
            className="fixed z-[70] w-56 rounded-2xl border border-line bg-surface p-1.5 text-left shadow-2xl"
          >
            {shown.map((a) => (
              <button
                key={a.label}
                role="menuitem"
                onClick={(e) => {
                  e.stopPropagation();
                  setPos(null);
                  a.onClick();
                }}
                className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm hover:bg-surface-2 ${a.danger ? "text-red-500" : ""}`}
              >
                <a.icon className="size-4" /> {a.label}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

/** Small stat tiles shown above tables. */
export function Stats({ items }: { items: { label: string; value: React.ReactNode; icon: React.ElementType; sub?: string }[] }) {
  return (
    <div className={`mb-5 grid grid-cols-2 gap-3 ${items.length >= 4 ? "xl:grid-cols-4" : "lg:grid-cols-3"}`}>
      {items.map((s, i) => (
        <motion.div key={s.label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
          <Card className="flex h-full items-center gap-3 p-3 sm:gap-4 sm:p-4">
            <span className="hidden size-11 shrink-0 place-items-center rounded-2xl bg-brand/10 text-brand sm:grid"><s.icon className="size-5" /></span>
            <div className="min-w-0">
              <div className="font-display text-xl font-extrabold sm:text-2xl">{s.value}</div>
              <div className="truncate text-xs text-muted">{s.label}{s.sub ? ` · ${s.sub}` : ""}</div>
            </div>
          </Card>
        </motion.div>
      ))}
    </div>
  );
}

/** Person cell: avatar initials, name and a second line. */
export function PersonCell({ name, sub, you }: { name: string; sub?: string; you?: boolean }) {
  const ini = name.trim().split(/\s+/).map((p) => p[0]).slice(0, 2).join("").toUpperCase();
  return (
    <div className="flex items-center gap-3">
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-accent-gradient text-xs font-bold text-white">{ini}</span>
      <div className="min-w-0">
        <div className="truncate font-semibold">{name}{you && <span className="ml-1.5 text-xs font-normal text-muted">(you)</span>}</div>
        {sub && <div className="truncate text-xs text-muted">{sub}</div>}
      </div>
    </div>
  );
}

export function Toggle({ checked, onChange, label, sub }: { checked: boolean; onChange: (v: boolean) => void; label: string; sub?: string }) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 rounded-2xl border border-line p-4 transition-colors hover:border-brand/30">
      <span>
        <span className="block text-sm font-semibold">{label}</span>
        {sub && <span className="mt-0.5 block text-xs text-muted">{sub}</span>}
      </span>
      <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${checked ? "bg-brand" : "bg-line"}`}>
        <motion.span layout transition={{ type: "spring", stiffness: 500, damping: 32 }} className={`absolute top-0.5 size-5 rounded-full bg-white shadow ${checked ? "right-0.5" : "left-0.5"}`} />
      </button>
    </label>
  );
}
