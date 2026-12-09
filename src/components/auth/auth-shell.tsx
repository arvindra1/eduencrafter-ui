"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useMotionTemplate, useMotionValue } from "framer-motion";
import { ArrowLeft, BadgeCheck, FlaskConical, Layers, LifeBuoy, Megaphone, ShieldCheck } from "lucide-react";
import { Orbit } from "./orbit";
import { ParticleField } from "../particle-field";
import { BrandMark, BrandName, productName } from "../branding";
import { PortalProvider, usePortal } from "./portal-context";
import { ThemeToggle } from "../theme-toggle";
import { config } from "@/lib/config";
import { domains } from "@/data/domains";

const lines = ["Learn with live labs.", "Build real projects.", "Grow your career.", "Together."];

/** Split-screen layout for every auth screen: animated brand panel on the left, form on the right. */
export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <PortalProvider>
      <Shell>{children}</Shell>
    </PortalProvider>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  const portal = usePortal();
  const b = portal?.branding;
  const custom = !!b && !!(b.namePart1 || b.namePart2);
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((v) => (v + 1) % lines.length), 2600);
    return () => clearInterval(t);
  }, []);

  const sx = useMotionValue(-1000);
  const sy = useMotionValue(-1000);
  const spotlight = useMotionTemplate`radial-gradient(520px circle at ${sx}px ${sy}px, rgb(var(--glow) / 0.14), transparent 70%)`;

  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      {/* brand panel */}
      <aside
        className="relative hidden overflow-hidden border-r border-line bg-surface-2/40 lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:self-start"
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          sx.set(e.clientX - r.left);
          sy.set(e.clientY - r.top);
        }}
      >
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="absolute inset-0 grid-bg animate-grid mask-radial" />
          <div className="absolute -left-32 -top-32 size-[30rem] animate-blob rounded-full bg-brand/25 blur-3xl" />
          <div className="absolute -right-24 top-1/3 size-[26rem] animate-blob rounded-full bg-brand-2/20 blur-3xl [animation-delay:-6s]" />
          <div className="absolute bottom-[-10rem] left-1/4 size-[24rem] animate-blob rounded-full bg-accent/20 blur-3xl [animation-delay:-12s]" />
          <ParticleField />
          <motion.div className="absolute inset-0" style={{ background: spotlight }} />
        </div>

        <div className="relative flex items-center justify-between p-8">
          <a href={config.websiteUrl} className="flex items-center gap-2">
            <BrandMark branding={b} className="size-11" />
            <BrandName branding={b} tagline />
          </a>
          <a href={config.websiteUrl} className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface/70 px-3.5 py-2 text-xs font-semibold text-muted backdrop-blur hover:text-fg">
            <ArrowLeft className="size-3.5" /> Back to website
          </a>
        </div>

        <div className="relative flex flex-1 flex-col items-center justify-center px-10">
          <motion.div initial={{ opacity: 0, scale: 0.85, rotate: -8 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }} className="w-full max-w-[min(420px,46vh)]">
            <Orbit />
          </motion.div>

          <div className="mt-12 text-center">
            <div className="font-display text-3xl font-extrabold tracking-tight xl:text-4xl">
              {custom ? (
                <>
                  {b!.namePart1 && <span>{b!.namePart1}</span>}
                  {b!.namePart2 && <span className="text-gradient">{b!.namePart2}</span>}
                </>
              ) : (
                <>
                  <span className="text-gradient">EduEncrafters</span> <span className="text-accent-gradient">Portal</span>
                </>
              )}
            </div>
            <div className="relative mx-auto mt-3 h-8 overflow-hidden font-display text-lg font-semibold text-muted">
              <AnimatePresence mode="popLayout">
                <motion.div key={i} initial={{ y: "100%", opacity: 0, filter: "blur(4px)" }} animate={{ y: 0, opacity: 1, filter: "blur(0px)" }} exit={{ y: "-100%", opacity: 0, filter: "blur(4px)" }} transition={{ duration: 0.5 }}>
                  {lines[i]}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          {/* floating facts */}
          <motion.div initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.9 }} className="absolute left-8 top-[18%] hidden xl:block">
            <div className="glass animate-float rounded-2xl p-3.5 shadow-xl">
              <div className="flex items-center gap-2 text-xs font-medium text-muted"><FlaskConical className="size-4 text-brand" /> Live cloud labs</div>
              <div className="mt-1 text-sm font-bold">Practice in real sandboxes</div>
            </div>
          </motion.div>
          <motion.div initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 1.1 }} className="absolute right-8 top-[26%] hidden xl:block">
            <div className="glass animate-float rounded-2xl p-3.5 shadow-xl [animation-delay:-2s]">
              <div className="flex items-center gap-2 text-xs font-medium text-muted"><Layers className="size-4 text-accent" /> Tech domains</div>
              <div className="mt-1 font-display text-2xl font-extrabold text-accent-gradient">{domains.length}+</div>
            </div>
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.3 }} className="absolute bottom-[20%] left-10 hidden xl:block [@media(max-height:820px)]:hidden">
            <div className="glass animate-float rounded-2xl p-3.5 shadow-xl [animation-delay:-4s]">
              <div className="flex items-center gap-2 text-xs font-medium text-muted"><BadgeCheck className="size-4 text-emerald-500" /> Verifiable credentials</div>
              <div className="mt-1 text-sm font-bold">On every program</div>
            </div>
          </motion.div>
        </div>

        <div className="relative mask-fade-x overflow-hidden border-t border-line/70 py-4">
          <div className="flex w-max animate-[marquee_40s_linear_infinite] gap-3">
            {[...domains, ...domains].map((d, k) => (
              <span key={k} className="whitespace-nowrap rounded-full border border-line bg-surface/70 px-3 py-1 text-xs font-semibold text-muted">{d}</span>
            ))}
          </div>
        </div>
      </aside>

      {/* form side */}
      <main className="relative flex flex-col overflow-hidden">
        <div aria-hidden className="pointer-events-none absolute inset-0 lg:hidden">
          <div className="absolute -left-24 -top-24 size-80 animate-blob rounded-full bg-brand/20 blur-3xl" />
          <div className="absolute -right-24 top-40 size-72 animate-blob rounded-full bg-accent/15 blur-3xl [animation-delay:-6s]" />
          <div className="absolute inset-0 grid-bg mask-radial opacity-60" />
          <ParticleField className="opacity-50" />
        </div>
        <header className="relative flex items-center justify-between p-5 sm:p-8">
          <a href={config.websiteUrl} className="flex items-center gap-2 lg:invisible">
            <BrandMark branding={b} className="size-10" />
            <BrandName branding={b} />
          </a>
          <ThemeToggle />
        </header>

        <div className="relative flex flex-1 items-center justify-center px-5 pb-10 sm:px-8">
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }} className="w-full max-w-[440px]">
            {portal?.announcement && (
              <div role="status" className="mb-6 flex items-start gap-3 rounded-2xl border border-accent/30 bg-accent/10 px-4 py-3 text-sm">
                <Megaphone className="mt-0.5 size-4 shrink-0 text-accent" />
                <span>{portal.announcement}</span>
              </div>
            )}
            {children}
          </motion.div>
        </div>

        <footer className="relative flex flex-wrap items-center justify-center gap-x-5 gap-y-2 px-5 pb-6 text-xs text-muted">
          <span className="flex items-center gap-1.5"><ShieldCheck className="size-3.5 text-emerald-500" /> Secured with OTP verification</span>
          <a href={`${config.websiteUrl}/privacy`} className="hover:text-fg">Privacy</a>
          <a href={`${config.websiteUrl}/terms`} className="hover:text-fg">Terms</a>
          {(portal?.supportEmail || portal?.supportPhone) && (
            <span className="flex items-center gap-1.5">
              <LifeBuoy className="size-3.5" /> Help:
              {portal.supportEmail && <a href={`mailto:${portal.supportEmail}`} className="hover:text-fg">{portal.supportEmail}</a>}
              {portal.supportEmail && portal.supportPhone && "·"}
              {portal.supportPhone && <a href={`tel:${portal.supportPhone.replace(/\s/g, "")}`} className="hover:text-fg">{portal.supportPhone}</a>}
            </span>
          )}
          <Link href="/login" className="hover:text-fg">© {2026} {productName(b)}</Link>
        </footer>
      </main>
    </div>
  );
}

/** Card heading used at the top of each auth form. */
export function AuthHeading({ eyebrow, title, sub }: { eyebrow?: string; title: React.ReactNode; sub?: React.ReactNode }) {
  return (
    <div className="mb-7">
      {eyebrow && (
        <span className="inline-flex items-center gap-2 rounded-full border border-brand/25 bg-brand/8 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-brand">
          <span className="size-1.5 animate-pulse rounded-full bg-brand" /> {eyebrow}
        </span>
      )}
      <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">{title}</h1>
      {sub && <p className="mt-2 text-sm text-muted sm:text-base">{sub}</p>}
    </div>
  );
}
