import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Reveal } from "./motion";

export function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-brand/25 bg-brand/8 px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-brand">
      <span className="relative flex size-1.5">
        <span className="absolute inset-0 animate-ping rounded-full bg-brand opacity-60" />
        <span className="relative size-1.5 rounded-full bg-brand" />
      </span>
      {children}
    </span>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  sub,
  align = "center",
}: {
  eyebrow?: string;
  title: React.ReactNode;
  sub?: React.ReactNode;
  align?: "center" | "left";
}) {
  return (
    <Reveal className={`max-w-3xl ${align === "center" ? "mx-auto text-center" : ""}`}>
      {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
      <h2 className="mt-4 font-display text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl lg:text-[2.75rem]">
        {title}
      </h2>
      {sub && <p className="mt-4 text-base leading-relaxed text-muted sm:text-lg">{sub}</p>}
    </Reveal>
  );
}

export function Section({
  children,
  className = "",
  id,
}: {
  children: React.ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <section id={id} className={`relative py-20 sm:py-24 lg:py-28 ${className}`}>
      <div className="container-x">{children}</div>
    </section>
  );
}

export function ButtonLink({
  href,
  children,
  variant = "primary",
  className = "",
}: {
  href: string;
  children: React.ReactNode;
  variant?: "primary" | "ghost";
  className?: string;
}) {
  if (variant === "ghost")
    return (
      <Link
        href={href}
        className={`group inline-flex items-center justify-center gap-2 rounded-full border border-line bg-surface/70 px-6 py-3.5 text-sm font-semibold backdrop-blur transition-all hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-lg ${className}`}
      >
        {children}
        <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
      </Link>
    );
  return (
    <Link
      href={href}
      className={`group relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-full bg-accent-gradient animate-gradient px-6 py-3.5 text-sm font-semibold text-white shadow-[0_10px_30px_-10px_rgb(var(--glow-accent)/0.75)] transition-all hover:-translate-y-0.5 hover:shadow-[0_16px_40px_-10px_rgb(var(--glow-accent)/0.85)] ${className}`}
    >
      <span className="absolute inset-y-0 left-0 w-1/3 animate-shine bg-gradient-to-r from-transparent via-white/35 to-transparent" />
      <span className="relative">{children}</span>
      <ArrowRight className="relative size-4 transition-transform group-hover:translate-x-1" />
    </Link>
  );
}

export function Initials({ name, className = "size-12" }: { name: string; className?: string }) {
  const initials = name
    .replace(/^(Dr\.|Prof\.)\s*/i, "")
    .split(/\s+/)
    .filter((p) => /^[A-Z]/.test(p))
    .map((p) => p[0])
    .slice(0, 2)
    .join("");
  return (
    <span
      className={`grid shrink-0 place-items-center rounded-full bg-brand-gradient font-display text-sm font-bold text-white ring-4 ring-surface ${className}`}
    >
      {initials}
    </span>
  );
}

/** Animated aurora background for heroes and CTAs */
export function Aurora({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}>
      <div className="absolute inset-0 grid-bg animate-grid mask-radial" />
      <div className="absolute -left-32 -top-32 size-[28rem] animate-blob rounded-full bg-brand/25 blur-3xl" />
      <div className="absolute -right-24 top-10 size-[26rem] animate-blob rounded-full bg-brand-2/20 blur-3xl [animation-delay:-6s]" />
      <div className="absolute bottom-[-10rem] left-1/3 size-[24rem] animate-blob rounded-full bg-accent/20 blur-3xl [animation-delay:-12s]" />
    </div>
  );
}
