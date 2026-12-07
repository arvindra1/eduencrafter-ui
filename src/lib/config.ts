/** Public runtime config, read from NEXT_PUBLIC_* env vars (see .env.example). */
export const config = {
  /** Base URL of gateway-api. All auth calls go to `${apiBase}/auth/...`. */
  apiBase: (process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8080").replace(/\/$/, ""),
  /** Marketing website, for the "Back to website" link. */
  websiteUrl: (process.env.NEXT_PUBLIC_WEBSITE_URL ?? "http://localhost:3001").replace(/\/$/, ""),
  /** When true, auth calls are simulated in the browser (OTP is 123456). Use until auth + gateway-api exist. */
  mockAuth: process.env.NEXT_PUBLIC_MOCK_AUTH === "true",
};
