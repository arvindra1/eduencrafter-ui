"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, CheckCircle2, MailCheck, RotateCw, ShieldCheck } from "lucide-react";
import { AuthHeading } from "@/components/auth/auth-shell";
import { FormError, OtpInput, PrimaryButton } from "@/components/auth/fields";
import { ApiError, authApi, isSession, nextStepFor } from "@/lib/auth-api";
import { otpContext, type OtpContext } from "@/lib/otp-context";

export function VerifyForm() {
  const router = useRouter();
  const [ctx, setCtx] = useState<OtpContext | null>(null);
  const [ready, setReady] = useState(false);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [left, setLeft] = useState(0);
  const [done, setDone] = useState(false);
  const [resent, setResent] = useState(false);

  useEffect(() => {
    const c = otpContext.get();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCtx(c);
    setLeft(c?.resendAfter ?? 30);
    setReady(true);
  }, []);

  useEffect(() => {
    if (left <= 0) return;
    const t = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);

  async function verify(value = code) {
    if (!ctx || value.length !== 6) {
      setError("Enter the 6-digit code");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const res = await authApi.verifyOtp(ctx.identifier, value, ctx.purpose);
      if ("passwordChangeRequired" in res && res.passwordChangeRequired) {
        // first login with an admin-issued password: set a personal one before entering
        otpContext.set({ ...ctx, resetToken: res.resetToken });
        router.push("/set-password");
        return;
      }
      setDone(true);
      otpContext.clear();
      const next = isSession(res) ? nextStepFor(res) : "/dashboard";
      setTimeout(() => router.push(next), 1400);
    } catch (e) {
      setError((e as ApiError).message);
      setCode("");
    } finally {
      setLoading(false);
    }
  }

  async function resend() {
    if (!ctx || left > 0) return;
    setError("");
    try {
      const sent = await authApi.sendOtp(ctx.identifier, ctx.purpose);
      setLeft(sent.resendAfter);
      setResent(true);
      setTimeout(() => setResent(false), 3000);
    } catch (e) {
      setError((e as ApiError).message);
    }
  }

  if (!ready) return <div className="h-96" />;

  if (!ctx && !done) {
    return (
      <div className="text-center">
        <AuthHeading title="Session expired" sub="Your verification step has expired. Please start again." />
        <Link href="/login" className="inline-flex items-center gap-2 rounded-2xl bg-brand-gradient px-6 py-3 text-sm font-bold text-white">
          <ArrowLeft className="size-4" /> Back to log in
        </Link>
      </div>
    );
  }

  const back = ctx?.purpose === "signup" ? "/signup" : "/login";

  return (
    <AnimatePresence mode="wait">
      {done ? (
        <motion.div key="done" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="flex flex-col items-center py-10 text-center">
          <div className="relative">
            <span className="absolute inset-0 animate-pulse-ring rounded-full bg-emerald-500/40" />
            <motion.span initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 200, damping: 12 }} className="relative grid size-24 place-items-center rounded-full bg-emerald-500 text-white shadow-xl">
              <CheckCircle2 className="size-12" />
            </motion.span>
          </div>
          <h2 className="mt-6 font-display text-2xl font-extrabold">{ctx?.purpose === "signup" ? "Account verified!" : "You're signed in!"}</h2>
          <p className="mt-2 text-sm text-muted">Taking you to your dashboard…</p>
          <div className="mt-5 h-1.5 w-48 overflow-hidden rounded-full bg-surface-2">
            <motion.div className="h-full bg-accent-gradient" initial={{ width: 0 }} animate={{ width: "100%" }} transition={{ duration: 1.3 }} />
          </div>
        </motion.div>
      ) : (
        <motion.div key="form" exit={{ opacity: 0, y: -10 }}>
          <Link href={back} className="mb-6 inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-fg">
            <ArrowLeft className="size-4" /> Change {ctx?.identifier.includes("@") ? "email" : "number"}
          </Link>

          <div className="relative mb-6 grid size-16 place-items-center rounded-2xl bg-brand-gradient text-white shadow-lg">
            <span className="absolute inset-0 animate-pulse-ring rounded-2xl bg-brand/30" />
            <MailCheck className="relative size-8" />
          </div>

          <AuthHeading
            eyebrow={ctx?.purpose === "signup" ? "Step 2 of 2 · Verify" : "Step 2 of 2 · Verify it's you"}
            title={<>Enter the <span className="text-gradient">6-digit code</span></>}
            sub={
              <>
                We sent a code to <b className="text-fg">{ctx?.sentTo}</b>. It expires in 10 minutes.
              </>
            }
          />

          <form
            onSubmit={(e) => {
              e.preventDefault();
              verify();
            }}
            className="space-y-5"
          >
            <OtpInput value={code} onChange={setCode} error={!!error} onComplete={(v) => verify(v)} />
            <FormError message={error} />
            <PrimaryButton type="submit" loading={loading} disabled={code.length !== 6}>
              <ShieldCheck className="size-4" /> Verify &amp; continue
            </PrimaryButton>
          </form>

          <div className="mt-6 flex items-center justify-between rounded-2xl border border-line bg-surface-2/50 px-4 py-3 text-sm">
            <span className="text-muted">Didn&apos;t get the code?</span>
            {left > 0 ? (
              <span className="flex items-center gap-2 font-semibold text-muted">
                <svg viewBox="0 0 20 20" className="size-5 -rotate-90">
                  <circle cx="10" cy="10" r="8" fill="none" stroke="var(--line)" strokeWidth="2.5" />
                  <circle cx="10" cy="10" r="8" fill="none" stroke="var(--brand)" strokeWidth="2.5" strokeDasharray={50.3} strokeDashoffset={50.3 * (1 - left / (ctx?.resendAfter || 30))} strokeLinecap="round" className="transition-all duration-1000 ease-linear" />
                </svg>
                Resend in 0:{String(left).padStart(2, "0")}
              </span>
            ) : (
              <button type="button" onClick={resend} className="flex items-center gap-1.5 font-bold text-brand hover:underline">
                <RotateCw className="size-4" /> Resend code
              </button>
            )}
          </div>
          <AnimatePresence>
            {resent && (
              <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-3 text-center text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                A new code is on its way.
              </motion.p>
            )}
          </AnimatePresence>

        </motion.div>
      )}
    </AnimatePresence>
  );
}
