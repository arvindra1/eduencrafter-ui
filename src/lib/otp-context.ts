import type { OtpPurpose } from "./auth-api";

/** Carries the pending auth step between screens without putting emails/phones in the URL. */
export type OtpContext = { identifier: string; purpose: OtpPurpose; sentTo: string; resendAfter: number; next?: string; resetToken?: string };

const KEY = "ee_otp_ctx";

export const otpContext = {
  set(ctx: OtpContext) {
    try {
      sessionStorage.setItem(KEY, JSON.stringify(ctx));
    } catch {}
  },
  get(): OtpContext | null {
    try {
      return JSON.parse(sessionStorage.getItem(KEY) || "null");
    } catch {
      return null;
    }
  },
  clear() {
    try {
      sessionStorage.removeItem(KEY);
    } catch {}
  },
};

export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());
export const isPhone = (v: string) => /^(\+91[\s-]?)?[6-9]\d{9}$/.test(v.replace(/\s/g, ""));
export const normalizeId = (v: string) => (isEmail(v) ? v.trim().toLowerCase() : v.replace(/[\s-]/g, ""));
