import { config } from "./config";

/**
 * Client for the auth service (Go, see ../auth). The session is an httpOnly cookie,
 * so every call sends credentials. Full route list: ../README.md and ../auth/README.md.
 */

export type User = {
  id: string;
  name: string;
  email: string;
  phone?: string;
  status: "pending" | "active" | "disabled";
  isSuperAdmin: boolean;
  mustResetPassword: boolean;
  profileType?: string;
  lastLoginAt?: string;
  themeColor?: string;
  createdAt: string;
};
/** Organization look: product name in two parts, theme colour, logo and favicon (URLs are relative to the API). */
export type Branding = { orgId?: string; namePart1: string; namePart2: string; themeColor: string; logoUrl?: string; faviconUrl?: string };
export type PublicPortal = { allowSignup: boolean; signupTypes: string[]; supportEmail: string; supportPhone: string; announcement: string; loginOtp: boolean; branding: Branding };
export type RoleRef = { id: string; key: string; name: string };
export type OrgRef = { id: string; name: string; slug: string; type: "public" | "tenant"; roles: RoleRef[] };
export type SessionInfo = {
  user: User;
  isSuperAdmin: boolean;
  orgs: OrgRef[];
  activeOrg: OrgRef | null;
  permissions: string[];
  needsOrgSelection: boolean;
  branding: Branding;
};
export type OtpPurpose = "login" | "signup" | "reset";
export type OtpSent = { otpRequired?: boolean; sentTo: string; resendAfter: number };
export type VerifyResult = (SessionInfo & { passwordChangeRequired?: undefined }) | { passwordChangeRequired: true; resetToken: string } | { resetToken: string };
/** Login answers with an OTP step, or (when the login code is turned off) the same result as OTP verification. */
export type LoginResult = OtpSent | VerifyResult;

export class ApiError extends Error {
  constructor(message: string, public status = 0, public field?: string) {
    super(message);
  }
}

export async function call<T>(path: string, init?: { method?: string; json?: unknown }): Promise<T> {
  let res: Response;
  const method = init?.method ?? (init?.json !== undefined ? "POST" : "GET");
  try {
    res = await fetch(`${config.apiBase}${path}`, {
      method,
      credentials: "include",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: init?.json !== undefined ? JSON.stringify(init.json) : undefined,
    });
  } catch {
    throw new ApiError("Can't reach the server. Check your connection and try again.");
  }
  const data = (await res.json().catch(() => ({}))) as { error?: string; field?: string } & T;
  if (!res.ok) throw new ApiError(data.error || "Something went wrong. Please try again.", res.status, data.field);
  return data;
}

export const authApi = {
  /** Step 1: checks the password and emails an OTP. No session yet. */
  login: (identifier: string, password: string) => call<LoginResult>("/auth/login", { json: { identifier, password } }),
  sendOtp: (identifier: string, purpose: OtpPurpose) => call<OtpSent>("/auth/otp/send", { json: { identifier, purpose } }),
  verifyOtp: (identifier: string, code: string, purpose: OtpPurpose) => call<VerifyResult>("/auth/otp/verify", { json: { identifier, code, purpose } }),
  signup: (body: { name: string; email: string; phone: string; role: string; password: string }) => call<OtpSent>("/auth/signup", { json: body }),
  /** For "reset" tokens returns {ok}; for first-login tokens returns a SessionInfo. */
  resetPassword: (identifier: string, resetToken: string, password: string) =>
    call<SessionInfo | { ok: true }>("/auth/password/reset", { json: { identifier, resetToken, password } }),
  changePassword: (currentPassword: string, newPassword: string) => call<{ ok: true }>("/auth/password/change", { json: { currentPassword, newPassword } }),
  me: () => call<SessionInfo>("/auth/me"),
  switchOrg: (orgId: string) => call<SessionInfo>("/auth/switch-org", { json: { orgId } }),
  logout: () => call<{ ok: true }>("/auth/logout", { json: {} }),
  setThemeColor: (themeColor: string) => call<SessionInfo>("/auth/me/preferences", { method: "PATCH", json: { themeColor } }),
  portal: (org?: string) => call<PublicPortal>(`/public/portal${org ? `?org=${encodeURIComponent(org)}` : ""}`),
};

export const isSession = (r: unknown): r is SessionInfo => !!r && typeof r === "object" && "user" in r && "orgs" in r;

/** Where to go after a successful sign-in. */
export const nextStepFor = (s: SessionInfo) => (s.needsOrgSelection ? "/select-org" : "/dashboard");
