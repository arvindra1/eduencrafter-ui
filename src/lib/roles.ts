import type { SessionInfo } from "./auth-api";

export type PortalRole = "super_admin" | "org_admin" | "tutor" | "learner";

function roleTokens(s: SessionInfo): string[] {
  const roles = s.activeOrg?.roles ?? [];
  return roles.flatMap((r) => [r.key.toLowerCase(), r.name.toLowerCase()]);
}

export function hasPerm(s: SessionInfo, ...perms: string[]): boolean {
  if (s.isSuperAdmin) return true;
  if (s.permissions.includes("*")) return true;
  return perms.some((p) => s.permissions.includes(p));
}

export function isOrgAdmin(s: SessionInfo): boolean {
  if (s.isSuperAdmin) return true;
  const toks = roleTokens(s);
  if (toks.some((t) => t.includes("admin"))) return true;
  return hasPerm(s, "org.settings", "portal.manage", "payments.manage", "roles.manage");
}

export function isTutorOrAbove(s: SessionInfo): boolean {
  if (isOrgAdmin(s)) return true;
  const toks = roleTokens(s);
  if (toks.some((t) => ["tutor", "instructor", "faculty", "teacher"].some((k) => t.includes(k)))) return true;
  return hasPerm(s, "courses.manage", "exams.manage", "assessments.manage", "exams.proctor");
}

export function getPrimaryRole(s: SessionInfo): PortalRole {
  if (s.isSuperAdmin) return "super_admin";
  if (isOrgAdmin(s)) return "org_admin";
  if (isTutorOrAbove(s)) return "tutor";
  return "learner";
}

export function roleCaps(s: SessionInfo) {
  const superAdmin = s.isSuperAdmin;
  const orgAdmin = isOrgAdmin(s);
  const staff = isTutorOrAbove(s);
  return {
    role: getPrimaryRole(s),
    isSuperAdmin: superAdmin,
    isOrgAdmin: orgAdmin,
    isStaff: staff,
    canManageCourses: superAdmin || staff || hasPerm(s, "courses.manage"),
    canManagePortal: superAdmin || orgAdmin || hasPerm(s, "portal.manage", "settings.manage", "branding.manage"),
    canManagePayments: superAdmin || orgAdmin || hasPerm(s, "payments.manage"),
    canManageExams: superAdmin || staff || hasPerm(s, "exams.manage", "assessments.manage"),
    canProctorExams: superAdmin || staff || hasPerm(s, "exams.proctor", "exams.manage"),
    canManageAssessments: superAdmin || staff || hasPerm(s, "assessments.manage", "courses.manage"),
    canHostVideo: superAdmin || staff,
  };
}

export const fmtINR = (paise: number, currency = "INR") => {
  const major = (paise || 0) / 100;
  try {
    return new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: major % 1 === 0 ? 0 : 2 }).format(major);
  } catch {
    return `${currency} ${major.toFixed(2)}`;
  }
};
