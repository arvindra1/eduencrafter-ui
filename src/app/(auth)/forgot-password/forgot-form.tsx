"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, CheckCircle2, KeyRound, Lock, Mail, RotateCw } from "lucide-react";
import { AuthHeading } from "@/components/auth/auth-shell";
import { FormError, Input, OtpInput, PasswordStrength, PrimaryButton, passwordChecks } from "@/components/auth/fields";
import { ApiError, authApi } from "@/lib/auth-api";
import { isEmail, isPhone, normalizeId } from "@/lib/otp-context";
import { config } from "@/lib/config";

type Step = "id" | "code" | "password" | "done";

export function ForgotForm() {
  const [step, setStep] = useState<Step>("id");
  const [identifier, setIdentifier] = useState("");
  const [sentTo, setSentTo] = useState("");
  const [code, setCode] = useState("");
  const [token, setToken] = useState("");
  const [pw, setPw] = useState({ a: "", b: "" });
  const [error, setError] = useState("");
  const [fieldErr, setFieldErr] = useState("");
  const [loading, setLoading] = useState(false);
  const [left, setLeft] = useState(0);

  useEffect(() => {
    if (left <= 0) return;
    const t = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);

  const run = async (fn: () => Promise<void>) => {
    setError("");
    setLoading(true);
    try {
      await fn();
    } catch (e) {
      setError((e as ApiError).message);
    } finally {
      setLoading(false);
    }
  };

  const sendCode = () =>
    run(async () => {
      const id = normalizeId(identifier);
      const r = await authApi.sendOtp(id, "reset");
      setSentTo(r.sentTo);
      setLeft(r.resendAfter);
      setCode("");
      setStep("code");
    });

  const steps: Step[] = ["id", "code", "password", "done"];
  const idx = steps.indexOf(step);

  return (
    <div>
      <Link href="/login" className="mb-6 inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-fg">
        <ArrowLeft className="size-4" /> Back to log in
      </Link>

      <div className="mb-6 flex gap-1.5">
        {steps.slice(0, 3).map((s, k) => (
          <motion.span key={s} className={`h-1.5 rounded-full transition-colors duration-500 ${k <= idx ? "bg-accent" : "bg-line"}`} animate={{ flex: k === idx ? 3 : 1 }} />
        ))}
      </div>

      <AnimatePresence mode="wait">
        {step === "id" && (
          <motion.div key="id" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }}>
            <AuthHeading eyebrow="Reset password" title={<>Forgot your <span className="text-gradient">password?</span></>} sub="Enter your email or mobile and we'll send you a code to reset it." />
            <form
              noValidate
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                if (!isEmail(identifier) && !isPhone(identifier)) return setFieldErr("Enter a valid email or 10-digit mobile number");
                setFieldErr("");
                sendCode();
              }}
            >
              <Input label="Email or mobile number" icon={Mail} autoComplete="username" placeholder="you@example.com or 98XXXXXXXX" value={identifier} onChange={(e) => setIdentifier(e.target.value)} error={fieldErr} />
              <FormError message={error} />
              <PrimaryButton type="submit" loading={loading}>Send reset code <ArrowRight className="size-4" /></PrimaryButton>
            </form>
          </motion.div>
        )}

        {step === "code" && (
          <motion.div key="code" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }}>
            <AuthHeading eyebrow="Check your inbox" title={<>Enter the <span className="text-gradient">reset code</span></>} sub={<>We sent a 6-digit code to <b className="text-fg">{sentTo}</b>.</>} />
            <form
              className="space-y-5"
              onSubmit={(e) => {
                e.preventDefault();
                run(async () => {
                  const r = await authApi.verifyOtp(normalizeId(identifier), code, "reset");
                  setToken(r.resetToken ?? "");
                  setStep("password");
                });
              }}
            >
              <OtpInput value={code} onChange={setCode} error={!!error} />
              <FormError message={error} />
              <PrimaryButton type="submit" loading={loading} disabled={code.length !== 6}>Verify code <ArrowRight className="size-4" /></PrimaryButton>
            </form>
            <div className="mt-5 text-center text-sm">
              {left > 0 ? (
                <span className="text-muted">Resend code in 0:{String(left).padStart(2, "0")}</span>
              ) : (
                <button onClick={sendCode} className="inline-flex items-center gap-1.5 font-bold text-brand hover:underline"><RotateCw className="size-4" /> Resend code</button>
              )}
            </div>
          </motion.div>
        )}

        {step === "password" && (
          <motion.div key="pw" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }}>
            <AuthHeading eyebrow="Almost there" title={<>Set a new <span className="text-gradient">password</span></>} sub="Choose a strong password you haven't used before." />
            <form
              noValidate
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                if (passwordChecks(pw.a).filter((c) => c.ok).length < 4) return setFieldErr("Use 8+ characters with a mix of letters, numbers and symbols");
                if (pw.a !== pw.b) return setFieldErr("Passwords don't match");
                setFieldErr("");
                run(async () => {
                  await authApi.resetPassword(normalizeId(identifier), token, pw.a);
                  setStep("done");
                });
              }}
            >
              <div>
                <Input label="New password" icon={Lock} type="password" autoComplete="new-password" value={pw.a} onChange={(e) => setPw((v) => ({ ...v, a: e.target.value }))} />
                <PasswordStrength value={pw.a} />
              </div>
              <Input label="Confirm new password" icon={KeyRound} type="password" autoComplete="new-password" value={pw.b} onChange={(e) => setPw((v) => ({ ...v, b: e.target.value }))} error={fieldErr} />
              <FormError message={error} />
              <PrimaryButton type="submit" loading={loading}>Update password</PrimaryButton>
            </form>
          </motion.div>
        )}

        {step === "done" && (
          <motion.div key="done" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="flex flex-col items-center py-8 text-center">
            <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 200, damping: 12 }} className="grid size-24 place-items-center rounded-full bg-emerald-500 text-white shadow-xl">
              <CheckCircle2 className="size-12" />
            </motion.span>
            <h2 className="mt-6 font-display text-2xl font-extrabold">Password updated</h2>
            <p className="mt-2 text-sm text-muted">You can now log in with your new password.</p>
            <Link href="/login" className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-brand-gradient px-6 py-3 text-sm font-bold text-white shadow-lg">Go to log in <ArrowRight className="size-4" /></Link>
          </motion.div>
        )}
      </AnimatePresence>

      {config.mockAuth && step === "code" && <p className="mt-6 text-center text-xs text-muted">Demo mode: use code <b className="text-fg">123456</b>.</p>}
    </div>
  );
}
