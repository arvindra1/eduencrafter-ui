/** Public runtime config, read from NEXT_PUBLIC_* env vars (see .env.example). */
const base = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000").replace(/\/$/, "");
const pick = (v: string | undefined) => (v && v.trim() ? v.trim().replace(/\/$/, "") : base);

export const config = {
  /** Single gateway-api base URL (default). */
  apiBase: base,
  /** Optional per-service overrides when running without gateway-api. */
  portalApi: pick(process.env.NEXT_PUBLIC_PORTAL_API_URL),
  courseManageApi: pick(process.env.NEXT_PUBLIC_COURSE_MANAGE_API_URL),
  courseFetchApi: pick(process.env.NEXT_PUBLIC_COURSE_FETCH_API_URL),
  paymentApi: pick(process.env.NEXT_PUBLIC_PAYMENT_API_URL),
  examManageApi: pick(process.env.NEXT_PUBLIC_EXAM_MANAGE_API_URL),
  examConductApi: pick(process.env.NEXT_PUBLIC_EXAM_CONDUCT_API_URL),
  assessmentApi: pick(process.env.NEXT_PUBLIC_ASSESSMENT_API_URL),
  commApi: pick(process.env.NEXT_PUBLIC_COMM_API_URL),
  /** Marketing website, for the "Back to website" link. */
  websiteUrl: (process.env.NEXT_PUBLIC_WEBSITE_URL ?? "http://localhost:3000").replace(/\/$/, ""),
};

export function commWsUrl(): string {
  const httpBase = config.commApi;
  if (httpBase.startsWith("https://")) return "wss://" + httpBase.slice("https://".length) + "/ws/comm";
  if (httpBase.startsWith("http://")) return "ws://" + httpBase.slice("http://".length) + "/ws/comm";
  return httpBase + "/ws/comm";
}
