"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LayoutGroup, motion } from "framer-motion";
import { ArrowRight, Briefcase, GraduationCap, Lock, Mail, Phone, School, User } from "lucide-react";
import { AuthHeading } from "@/components/auth/auth-shell";
import { FormError, Input, PasswordStrength, PrimaryButton, passwordChecks } from "@/components/auth/fields";
import { ApiError, authApi } from "@/lib/auth-api";
import { usePortal } from "@/components/auth/portal-context";

type Role = "student" | "college" | "corporate";
import { isEmail, isPhone, normalizeId, otpContext } from "@/lib/otp-context";
import { config } from "@/lib/config";

const roles: { k: Role; l: string; d: string; icon: React.ElementType }[] = [
  { k: "student", l: "Learner", d: "Student or professional", icon: GraduationCap },
  { k: "college", l: "College", d: "TPO, faculty, admin", icon: School },
  { k: "corporate", l: "Company", d: "L&D, HR, manager", icon: Briefcase },
];

type Errors = Partial<Record<"name" | "email" | "phone" | "password" | "confirm" | "terms", string>>;

export function SignupForm() {
  const router = useRouter();
  const portal = usePortal();
  const allowed = roles.filter((r) => !portal || portal.signupTypes.includes(r.k));
  const [picked, setRole] = useState<Role>("student");
  const role = allowed.some((r) => r.k === picked) ? picked : (allowed[0]?.k ?? picked);
  const [f, setF] = useState({ name: "", email: "", phone: "", password: "", confirm: "" });
  const [terms, setTerms] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF((v) => ({ ...v, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");
    const next: Errors = {};
    if (f.name.trim().length < 2) next.name = "Enter your full name";
    if (!isEmail(f.email)) next.email = "Enter a valid email address";
    if (!isPhone(f.phone)) next.phone = "Enter a valid 10-digit mobile number";
    if (passwordChecks(f.password).filter((c) => c.ok).length < 4) next.password = "Use 8+ characters with a mix of letters, numbers and symbols";
    if (f.confirm !== f.password) next.confirm = "Passwords don't match";
    if (!terms) next.terms = "Please accept the terms to continue";
    setErrors(next);
    if (Object.keys(next).length) return;

    setLoading(true);
    try {
      const email = normalizeId(f.email);
      const sent = await authApi.signup({ name: f.name.trim(), email, phone: normalizeId(f.phone), role, password: f.password });
      otpContext.set({ identifier: email, purpose: "signup", ...sent, next: "/dashboard" });
      router.push("/verify");
    } catch (err) {
      const e2 = err as ApiError;
      if (e2.field && e2.field in f) setErrors({ [e2.field]: e2.message });
      else setFormError(e2.message);
    } finally {
      setLoading(false);
    }
  }

  if (portal && !portal.allowSignup)
    return (
      <div>
        <AuthHeading eyebrow="Sign-up closed" title={<>Accounts are created by <span className="text-gradient">administrators</span></>} sub="Self sign-up is turned off. Ask your organization's administrator to add you; you'll get an email with sign-in details." />
        <Link href="/login" className="group flex w-full items-center justify-center gap-2 rounded-2xl bg-brand-gradient py-3.5 text-sm font-bold text-white">
          Go to sign in <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
        </Link>
      </div>
    );

  return (
    <div>
      <AuthHeading eyebrow="Step 1 of 2 · Your details" title={<>Create your <span className="text-gradient">account</span></>} sub="Join EduEncrafters to access programs, labs and assessments." />

      <form onSubmit={submit} noValidate className="space-y-4">
        <div>
          <div className="mb-1.5 text-xs font-semibold text-muted">I am joining as</div>
          <LayoutGroup>
            <div className={`grid gap-2 ${allowed.length === 3 ? "grid-cols-3" : allowed.length === 2 ? "grid-cols-2" : "grid-cols-1"}`}>
              {allowed.map((r) => {
                const on = role === r.k;
                return (
                  <motion.button
                    key={r.k}
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    onClick={() => setRole(r.k)}
                    className={`relative flex flex-col items-center gap-1 rounded-2xl border p-3 text-center transition-colors ${on ? "border-transparent text-white" : "border-line bg-surface/60 hover:border-brand/40"}`}
                  >
                    {on && <motion.span layoutId="role" className="absolute inset-0 rounded-2xl bg-brand-gradient shadow-lg" transition={{ type: "spring", stiffness: 400, damping: 32 }} />}
                    <r.icon className={`relative size-5 ${on ? "" : "text-brand"}`} />
                    <span className="relative text-sm font-bold">{r.l}</span>
                    <span className={`relative hidden text-[10px] leading-tight sm:block ${on ? "text-white/80" : "text-muted"}`}>{r.d}</span>
                  </motion.button>
                );
              })}
            </div>
          </LayoutGroup>
        </div>

        <Input label="Full name" icon={User} autoComplete="name" placeholder="Your full name" value={f.name} onChange={set("name")} error={errors.name} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label={role === "student" ? "Email" : "Work email"} icon={Mail} type="email" autoComplete="email" placeholder="you@example.com" value={f.email} onChange={set("email")} error={errors.email} />
          <Input label="Mobile number" icon={Phone} type="tel" inputMode="numeric" autoComplete="tel" placeholder="98XXXXXXXX" maxLength={13} value={f.phone} onChange={set("phone")} error={errors.phone} />
        </div>
        <div>
          <Input label="Password" icon={Lock} type="password" autoComplete="new-password" placeholder="Create a strong password" value={f.password} onChange={set("password")} error={errors.password} />
          <PasswordStrength value={f.password} />
        </div>
        <Input label="Confirm password" icon={Lock} type="password" autoComplete="new-password" placeholder="Re-enter password" value={f.confirm} onChange={set("confirm")} error={errors.confirm} />

        <label className="flex cursor-pointer items-start gap-2.5 text-sm text-muted">
          <input type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} className="mt-0.5 size-4 accent-[var(--brand)]" />
          <span>
            I agree to the{" "}
            <a href={`${config.websiteUrl}/terms`} target="_blank" className="font-semibold text-brand hover:underline">Terms</a> and{" "}
            <a href={`${config.websiteUrl}/privacy`} target="_blank" className="font-semibold text-brand hover:underline">Privacy Policy</a>.
            {errors.terms && <span className="block text-xs text-red-500">{errors.terms}</span>}
          </span>
        </label>

        <FormError message={formError} />

        <PrimaryButton type="submit" loading={loading}>
          Create account &amp; verify <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
        </PrimaryButton>
      </form>

      <p className="mt-6 text-center text-sm text-muted">
        Already have an account?{" "}
        <Link href="/login" className="font-bold text-brand hover:underline">Log in</Link>
      </p>
    </div>
  );
}
