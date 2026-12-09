"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, KeyRound, Lock, ShieldCheck } from "lucide-react";
import { AuthHeading } from "@/components/auth/auth-shell";
import { FormError, Input, PasswordStrength, PrimaryButton, passwordChecks } from "@/components/auth/fields";
import { ApiError, authApi, isSession, nextStepFor } from "@/lib/auth-api";
import { otpContext, type OtpContext } from "@/lib/otp-context";

/** First login: replace the temporary password an administrator issued. */
export function SetPasswordForm() {
  const router = useRouter();
  const [ctx, setCtx] = useState<OtpContext | null>(null);
  const [ready, setReady] = useState(false);
  const [pw, setPw] = useState({ a: "", b: "" });
  const [fieldErr, setFieldErr] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCtx(otpContext.get());
    setReady(true);
  }, []);

  if (!ready) return <div className="h-96" />;
  if (!ctx?.resetToken)
    return (
      <div className="text-center">
        <AuthHeading title="Session expired" sub="Please log in again to continue." />
        <Link href="/login" className="inline-flex items-center gap-2 rounded-2xl bg-brand-gradient px-6 py-3 text-sm font-bold text-white">
          <ArrowLeft className="size-4" /> Back to log in
        </Link>
      </div>
    );

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (passwordChecks(pw.a).filter((c) => c.ok).length < 4) return setFieldErr("Use 8+ characters with a mix of letters, numbers and symbols");
    if (pw.a !== pw.b) return setFieldErr("Passwords don't match");
    setFieldErr("");
    setLoading(true);
    try {
      const res = await authApi.resetPassword(ctx!.identifier, ctx!.resetToken!, pw.a);
      otpContext.clear();
      router.push(isSession(res) ? nextStepFor(res) : "/login");
    } catch (err) {
      const e2 = err as ApiError;
      if (e2.field === "password") setFieldErr(e2.message);
      else setError(e2.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <div className="relative mb-6 grid size-16 place-items-center rounded-2xl bg-accent-gradient text-white shadow-lg">
        <span className="absolute inset-0 animate-pulse-ring rounded-2xl bg-accent/30" />
        <KeyRound className="relative size-8" />
      </div>
      <AuthHeading eyebrow="First sign-in" title={<>Create your <span className="text-gradient">own password</span></>} sub="Your account was created by an administrator. Replace the temporary password to continue." />
      <form onSubmit={submit} noValidate className="space-y-4">
        <div>
          <Input label="New password" icon={Lock} type="password" autoComplete="new-password" value={pw.a} onChange={(e) => setPw((v) => ({ ...v, a: e.target.value }))} />
          <PasswordStrength value={pw.a} />
        </div>
        <Input label="Confirm new password" icon={Lock} type="password" autoComplete="new-password" value={pw.b} onChange={(e) => setPw((v) => ({ ...v, b: e.target.value }))} error={fieldErr} />
        <FormError message={error} />
        <PrimaryButton type="submit" loading={loading}>
          <ShieldCheck className="size-4" /> Save password &amp; continue
        </PrimaryButton>
      </form>
    </div>
  );
}
