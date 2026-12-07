"use client";

import { forwardRef, useId, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, Eye, EyeOff, Loader2 } from "lucide-react";

/* ---------- text input ---------- */

type InputProps = React.InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  icon?: React.ElementType;
  error?: string;
  hint?: React.ReactNode;
  right?: React.ReactNode;
};

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input({ label, icon: Icon, error, hint, right, type, className = "", ...rest }, ref) {
  const id = useId();
  const [show, setShow] = useState(false);
  const isPw = type === "password";
  return (
    <div className={className}>
      <div className="mb-1.5 flex items-center justify-between">
        <label htmlFor={id} className="text-xs font-semibold text-muted">{label}</label>
        {right}
      </div>
      <div
        className={`group relative flex items-center rounded-2xl border bg-bg/70 transition focus-within:ring-4 ${
          error ? "border-red-500/60 focus-within:ring-red-500/10" : "border-line focus-within:border-brand/60 focus-within:ring-brand/10"
        }`}
      >
        {Icon && <Icon className="pointer-events-none absolute left-4 size-4 text-muted transition-colors group-focus-within:text-brand" />}
        <input
          ref={ref}
          id={id}
          type={isPw && show ? "text" : type}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-err` : undefined}
          className={`w-full rounded-2xl bg-transparent py-3.5 text-sm outline-none placeholder:text-muted/60 ${Icon ? "pl-11" : "pl-4"} ${isPw ? "pr-12" : "pr-4"}`}
          {...rest}
        />
        {isPw && (
          <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"} className="absolute right-3 grid size-8 place-items-center rounded-lg text-muted hover:text-fg">
            {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        )}
      </div>
      <AnimatePresence initial={false}>
        {error ? (
          <motion.p key="e" id={`${id}-err`} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="mt-1.5 flex items-center gap-1 text-xs text-red-500">
            <AlertCircle className="size-3.5" /> {error}
          </motion.p>
        ) : hint ? (
          <p className="mt-1.5 text-xs text-muted">{hint}</p>
        ) : null}
      </AnimatePresence>
    </div>
  );
});

/* ---------- buttons ---------- */

export function PrimaryButton({ loading, children, className = "", ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement> & { loading?: boolean }) {
  return (
    <button
      {...rest}
      disabled={loading || rest.disabled}
      className={`group relative inline-flex w-full items-center justify-center gap-2 overflow-hidden rounded-2xl bg-accent-gradient animate-gradient px-6 py-3.5 text-sm font-bold text-white shadow-[0_12px_30px_-10px_rgb(var(--glow-accent)/0.7)] transition-all hover:-translate-y-0.5 hover:shadow-[0_16px_40px_-10px_rgb(var(--glow-accent)/0.8)] disabled:pointer-events-none disabled:opacity-70 ${className}`}
    >
      <span className="absolute inset-y-0 left-0 w-1/3 animate-shine bg-gradient-to-r from-transparent via-white/35 to-transparent" />
      {loading && <Loader2 className="relative size-4 animate-spin" />}
      <span className="relative inline-flex items-center gap-2">{children}</span>
    </button>
  );
}

export function FormError({ message }: { message?: string }) {
  return (
    <AnimatePresence>
      {message && (
        <motion.div
          role="alert"
          initial={{ opacity: 0, y: -6, height: 0 }}
          animate={{ opacity: 1, y: 0, height: "auto", x: [0, -6, 6, -3, 0] }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.35 }}
          className="flex items-start gap-2 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-400"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" /> {message}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function Divider({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 text-xs font-medium text-muted">
      <span className="h-px flex-1 bg-line" />
      {children}
      <span className="h-px flex-1 bg-line" />
    </div>
  );
}

/* ---------- password strength ---------- */

export function passwordChecks(pw: string) {
  return [
    { ok: pw.length >= 8, l: "8+ characters" },
    { ok: /[A-Z]/.test(pw), l: "Uppercase" },
    { ok: /[a-z]/.test(pw), l: "Lowercase" },
    { ok: /\d/.test(pw), l: "Number" },
    { ok: /[^A-Za-z0-9]/.test(pw), l: "Symbol" },
  ];
}

export function PasswordStrength({ value }: { value: string }) {
  const checks = passwordChecks(value);
  const score = checks.filter((c) => c.ok).length;
  const label = ["Too weak", "Weak", "Fair", "Good", "Strong", "Excellent"][score];
  const color = score <= 2 ? "bg-red-500" : score === 3 ? "bg-amber-500" : "bg-emerald-500";
  if (!value) return null;
  return (
    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="mt-2.5">
      <div className="flex gap-1">
        {checks.map((_, i) => (
          <motion.span key={i} className={`h-1.5 flex-1 rounded-full ${i < score ? color : "bg-line"}`} initial={false} animate={{ scaleY: i < score ? 1 : 0.6 }} />
        ))}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]">
        <span className="font-semibold">{label}</span>
        {checks.map((c) => (
          <span key={c.l} className={c.ok ? "text-emerald-600 dark:text-emerald-400" : "text-muted"}>
            {c.ok ? "✓" : "•"} {c.l}
          </span>
        ))}
      </div>
    </motion.div>
  );
}

/* ---------- OTP ---------- */

export function OtpInput({ value, onChange, length = 6, error, autoFocus = true, onComplete }: { value: string; onChange: (v: string) => void; length?: number; error?: boolean; autoFocus?: boolean; onComplete?: (v: string) => void }) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const digits = Array.from({ length }, (_, i) => value[i] ?? "");

  const set = (next: string) => {
    const v = next.replace(/\D/g, "").slice(0, length);
    onChange(v);
    if (v.length === length) onComplete?.(v);
    refs.current[Math.min(v.length, length - 1)]?.focus();
  };

  return (
    <motion.div className="flex justify-between gap-2 sm:gap-3" animate={error ? { x: [0, -10, 10, -6, 6, 0] } : {}} transition={{ duration: 0.4 }}>
      {digits.map((d, i) => (
        <input
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          value={d}
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          autoFocus={autoFocus && i === 0}
          aria-label={`Digit ${i + 1}`}
          maxLength={length}
          onChange={(e) => {
            const typed = e.target.value.replace(/\D/g, "");
            if (!typed) return;
            if (typed.length > 1) return set(value.slice(0, i) + typed);
            set((value.slice(0, i) + typed + value.slice(i + 1)).slice(0, length));
          }}
          onKeyDown={(e) => {
            if (e.key === "Backspace") {
              e.preventDefault();
              if (d) onChange(value.slice(0, i) + value.slice(i + 1));
              else if (i > 0) {
                onChange(value.slice(0, i - 1) + value.slice(i));
                refs.current[i - 1]?.focus();
              }
            } else if (e.key === "ArrowLeft") refs.current[i - 1]?.focus();
            else if (e.key === "ArrowRight") refs.current[i + 1]?.focus();
          }}
          onPaste={(e) => {
            e.preventDefault();
            set(e.clipboardData.getData("text"));
          }}
          onFocus={(e) => e.target.select()}
          className={`aspect-square w-full min-w-0 rounded-2xl border-2 bg-bg/70 text-center font-display text-2xl font-extrabold outline-none transition-all sm:text-3xl ${
            error ? "border-red-500/70" : d ? "border-brand bg-brand/5 shadow-[0_8px_24px_-12px_rgb(var(--glow)/0.8)]" : "border-line focus:border-brand/60"
          } focus:-translate-y-0.5 focus:ring-4 focus:ring-brand/10`}
        />
      ))}
    </motion.div>
  );
}
