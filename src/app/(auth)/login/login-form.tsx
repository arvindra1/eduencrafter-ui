"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Lock, Mail, ShieldCheck } from "lucide-react";
import { AuthHeading } from "@/components/auth/auth-shell";
import { Divider, FormError, Input, PrimaryButton } from "@/components/auth/fields";
import { usePortal } from "@/components/auth/portal-context";
import { ApiError, authApi, isSession, nextStepFor } from "@/lib/auth-api";
import { isEmail, isPhone, normalizeId, otpContext } from "@/lib/otp-context";

/** Step 1 of 2: email/mobile + password. A correct password triggers an OTP; the session starts on /verify. */
export function LoginForm() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [errors, setErrors] = useState<{ identifier?: string; password?: string }>({});
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);
  const portal = usePortal();
  const otp = portal?.loginOtp ?? true;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");
    const next: typeof errors = {};
    if (!isEmail(identifier) && !isPhone(identifier)) next.identifier = "Enter a valid email or 10-digit mobile number";
    if (password.length < 8) next.password = "Password must be at least 8 characters";
    setErrors(next);
    if (Object.keys(next).length) return;

    const id = normalizeId(identifier);
    setLoading(true);
    try {
      const res = await authApi.login(id, password);
      if ("otpRequired" in res && res.otpRequired) {
        otpContext.set({ identifier: id, purpose: "login", sentTo: res.sentTo, resendAfter: res.resendAfter, next: "/dashboard" });
        router.push("/verify");
      } else if ("passwordChangeRequired" in res && res.passwordChangeRequired) {
        // sign-in code is turned off: go straight to choosing a personal password
        otpContext.set({ identifier: id, purpose: "login", sentTo: "", resendAfter: 0, next: "/dashboard", resetToken: res.resetToken });
        router.push("/set-password");
      } else {
        router.push(isSession(res) ? nextStepFor(res) : "/dashboard");
      }
    } catch (err) {
      const e2 = err as ApiError;
      if (e2.field === "password") setErrors({ password: e2.message });
      else setFormError(e2.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <AuthHeading eyebrow={otp ? "Step 1 of 2 · Sign in" : "Sign in"} title={<>Log in to your <span className="text-gradient">portal</span></>} sub="Continue learning, track progress and access your labs." />

      <form onSubmit={submit} noValidate className="space-y-4">
        <Input
          label="Email or mobile number"
          icon={Mail}
          autoComplete="username"
          placeholder="you@example.com or 98XXXXXXXX"
          value={identifier}
          onChange={(e) => setIdentifier(e.target.value)}
          error={errors.identifier}
        />
        <Input
          label="Password"
          icon={Lock}
          type="password"
          autoComplete="current-password"
          placeholder="Enter your password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password}
          right={<Link href="/forgot-password" className="text-xs font-semibold text-brand hover:underline">Forgot password?</Link>}
        />
        <label className="flex cursor-pointer items-center gap-2.5 text-sm text-muted">
          <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="size-4 accent-[var(--brand)]" />
          Keep me signed in on this device
        </label>

        {otp && (
          <div className="flex items-center gap-2.5 rounded-2xl bg-brand/8 px-4 py-3 text-xs text-muted">
            <ShieldCheck className="size-4 shrink-0 text-brand" />
            For your security, we&apos;ll send a 6-digit code to verify it&apos;s you.
          </div>
        )}

        <FormError message={formError} />

        <PrimaryButton type="submit" loading={loading}>
          Continue <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
        </PrimaryButton>
      </form>

      {portal?.allowSignup !== false && (
        <>
          <div className="my-6">
            <Divider>New here?</Divider>
          </div>
          <Link href="/signup" className="group flex w-full items-center justify-center gap-2 rounded-2xl border border-line bg-surface/70 py-3.5 text-sm font-bold transition-all hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-lg">
            Create an account <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
          </Link>
        </>
      )}

    </div>
  );
}
