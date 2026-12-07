import { config } from "./config";

/**
 * Client for the auth service, reached through gateway-api.
 * The session is an httpOnly cookie set by the auth service, so every call sends credentials.
 *
 * Contract (implemented later by auth/ behind gateway-api/):
 *   POST /auth/login           { identifier, password }            -> { otpRequired: true, sentTo, resendAfter }  (password ok, OTP sent)
 *   POST /auth/otp/send        { identifier, purpose }             -> { sentTo, resendAfter }
 *   POST /auth/otp/verify      { identifier, code, purpose }       -> { user? , resetToken? }
 *   POST /auth/signup          { name, email, phone, role, password } -> { sentTo, resendAfter }  (then verify with purpose "signup")
 *   POST /auth/password/reset  { identifier, resetToken, password } -> { ok: true }
 *   GET  /auth/me                                                   -> { user } | 401
 *   POST /auth/logout                                               -> { ok: true }
 */

export type Role = "student" | "college" | "corporate";
export type User = { id: string; name: string; email: string; phone?: string; role: Role };
export type OtpPurpose = "login" | "signup" | "reset";

export class ApiError extends Error {
  constructor(message: string, public status = 0, public field?: string) {
    super(message);
  }
}

async function call<T>(path: string, init?: RequestInit & { json?: unknown }): Promise<T> {
  if (config.mockAuth) return mock<T>(path, init?.json);
  let res: Response;
  try {
    res = await fetch(`${config.apiBase}${path}`, {
      method: init?.json !== undefined ? "POST" : init?.method ?? "GET",
      credentials: "include",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: init?.json !== undefined ? JSON.stringify(init.json) : undefined,
    });
  } catch {
    throw new ApiError("Can't reach the server. Check your connection and try again.");
  }
  const data = (await res.json().catch(() => ({}))) as { error?: string; message?: string; field?: string } & T;
  if (!res.ok) throw new ApiError(data.error || data.message || "Something went wrong. Please try again.", res.status, data.field);
  return data;
}

export const authApi = {
  /** Step 1 of login: checks the password and sends an OTP. The session starts only after /auth/otp/verify. */
  login: (identifier: string, password: string) =>
    call<{ otpRequired: true; sentTo: string; resendAfter: number }>("/auth/login", { json: { identifier, password } }),
  sendOtp: (identifier: string, purpose: OtpPurpose) => call<{ sentTo: string; resendAfter: number }>("/auth/otp/send", { json: { identifier, purpose } }),
  verifyOtp: (identifier: string, code: string, purpose: OtpPurpose) =>
    call<{ user?: User; resetToken?: string }>("/auth/otp/verify", { json: { identifier, code, purpose } }),
  signup: (body: { name: string; email: string; phone: string; role: Role; password: string }) =>
    call<{ sentTo: string; resendAfter: number }>("/auth/signup", { json: body }),
  resetPassword: (identifier: string, resetToken: string, password: string) =>
    call<{ ok: true }>("/auth/password/reset", { json: { identifier, resetToken, password } }),
  me: () => call<{ user: User }>("/auth/me"),
  logout: () => call<{ ok: true }>("/auth/logout", { json: {} }),
};

/* ---------------- mock mode (no backend) ---------------- */

const MOCK_OTP = "123456";
const KEY = "ee_mock_user";
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const mask = (id: string) =>
  id.includes("@") ? id.replace(/^(.{2}).*(@.*)$/, "$1••••$2") : id.replace(/^(\d{2})\d+(\d{2})$/, "$1••••••$2");

async function mock<T>(path: string, body: unknown): Promise<T> {
  await wait(700);
  const b = (body ?? {}) as Record<string, string>;
  const store = {
    get: (): User | null => {
      try {
        return JSON.parse(localStorage.getItem(KEY) || "null");
      } catch {
        return null;
      }
    },
    set: (u: User | null) => {
      try {
        if (u) localStorage.setItem(KEY, JSON.stringify(u));
        else localStorage.removeItem(KEY);
      } catch {}
    },
  };
  const fakeUser = (id: string, name = "Learner"): User => ({
    id: "u_demo",
    name,
    email: id.includes("@") ? id : "learner@example.com",
    phone: id.includes("@") ? undefined : id,
    role: "student",
  });

  switch (path) {
    case "/auth/login":
      if ((b.password ?? "").length < 8) throw new ApiError("Incorrect email/phone or password.", 401, "password");
      return { otpRequired: true, sentTo: mask(b.identifier), resendAfter: 30 } as T;
    case "/auth/otp/send":
    case "/auth/signup":
      if (path === "/auth/signup") sessionStorage.setItem("ee_mock_signup", JSON.stringify(b));
      return { sentTo: mask(b.identifier ?? b.email ?? ""), resendAfter: 30 } as T;
    case "/auth/otp/verify": {
      if (b.code !== MOCK_OTP) throw new ApiError("That code is incorrect. In demo mode the code is 123456.", 400, "code");
      if (b.purpose === "reset") return { resetToken: "demo-reset-token" } as T;
      let name = "Learner";
      try {
        name = JSON.parse(sessionStorage.getItem("ee_mock_signup") || "{}").name || name;
      } catch {}
      store.set(fakeUser(b.identifier, name));
      return { user: store.get() } as T;
    }
    case "/auth/password/reset":
      return { ok: true } as T;
    case "/auth/me": {
      const u = store.get();
      if (!u) throw new ApiError("Not signed in", 401);
      return { user: u } as T;
    }
    case "/auth/logout":
      store.set(null);
      return { ok: true } as T;
  }
  throw new ApiError("Unknown endpoint", 404);
}
