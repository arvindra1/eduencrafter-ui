import { config } from "./config";
import { ApiError, call, type Branding, type RoleRef, type User } from "./auth-api";

export type Org = {
  id: string;
  name: string;
  slug: string;
  type: "public" | "tenant";
  description?: string;
  status: "active" | "suspended";
  createdAt: string;
};
export type Member = {
  userId: string;
  name: string;
  email: string;
  phone?: string;
  userStatus: string;
  status: "active" | "suspended";
  mustResetPassword: boolean;
  roles: RoleRef[];
  groups: { id: string; name: string; type: string }[];
  lastLoginAt?: string;
  joinedAt: string;
};
export type OrgSummary = Org & { members: number; groups: number; customRoles: number; admins: Member[] };
export type Role = { id: string; orgId?: string; orgName?: string; key: string; name: string; description?: string; permissions: string[]; system: boolean; members: number };
export type Group = { id: string; orgId: string; orgName?: string; name: string; type: "class" | "batch" | "team"; description?: string; memberIds: string[]; memberCount: number; createdAt: string };
export type Permission = { key: string; label: string; description: string; grantable: boolean };
export type Activity = { id: string; actorName?: string; action: string; target?: string; detail?: string; createdAt: string };
export type AddMemberResult = { member: Member; created: boolean; emailSent: boolean; tempPassword?: string };
export type PlatformUser = User & { orgs: { orgId: string; orgName: string; orgType: string; roles: string[]; status: string }[] };
export type PlatformStats = { orgs: number; activeOrgs: number; users: number; superAdmins: number; groups: number; customRoles: number; pendingSignups: number; disabledUsers: number };
export type SMTPInfo = {
  configured: boolean;
  source: "db" | "env" | "none";
  host?: string;
  port?: number;
  secure?: boolean;
  username?: string;
  from?: string;
  passwordSet?: boolean;
  devLogOtp?: boolean;
};
export type PortalSettings = { allowSignup: boolean; signupTypes: string[]; signupRole: "learner" | "tutor"; supportEmail: string; supportPhone: string; announcement: string };
export type SecurityPolicy = { sessionHours: number; otpMinutes: number; maxFailedLogins: number; lockoutMinutes: number; minPasswordLength: number; loginOtp: boolean };
export type BrandingInfo = {
  own: { namePart1: string; namePart2: string; themeColor: string; hasLogo: boolean; hasFavicon: boolean; logoUrl?: string; faviconUrl?: string };
  effective: Branding;
  themeColors: string[];
  isPlatform: boolean;
};

/** Every list endpoint answers with one page of items plus totals. */
export type Paged<T> = { items: T[]; total: number; page: number; limit: number; pages: number };
export type PageQuery = { page?: number; limit?: number; sort?: string; search?: string };

const q = (o: Record<string, string | number | undefined>) => {
  const p = new URLSearchParams();
  Object.entries(o).forEach(([k, v]) => v !== undefined && v !== "" && p.set(k, String(v)));
  const s = p.toString();
  return s ? `?${s}` : "";
};

async function upload<T>(path: string, file: File, contentType: string): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${config.apiBase}${path}`, { method: "PUT", credentials: "include", headers: { "Content-Type": contentType, Accept: "application/json" }, body: file });
  } catch {
    throw new ApiError("Can't reach the server. Check your connection and try again.");
  }
  const data = (await res.json().catch(() => ({}))) as { error?: string; field?: string } & T;
  if (!res.ok) throw new ApiError(data.error || "Upload failed. Please try again.", res.status, data.field);
  return data;
}

export const adminApi = {
  /* ---------- super administrator ---------- */
  stats: () => call<PlatformStats>("/admin/stats"),
  listOrgs: (f: PageQuery & { status?: string; type?: string } = {}) => call<Paged<OrgSummary>>(`/admin/orgs${q(f)}`),
  allOrgs: () => call<Paged<Org>>("/admin/orgs?all=1"),
  createOrg: (body: { name: string; slug?: string; description?: string; admin: { name: string; email: string; phone?: string } }) =>
    call<{ org: Org; admin?: AddMemberResult; adminError?: string }>("/admin/orgs", { json: body }),
  org: (id: string) => call<{ org: OrgSummary }>(`/admin/orgs/${id}`),
  updateOrg: (id: string, body: Partial<Pick<Org, "name" | "description" | "status">>) => call<{ org: Org }>(`/admin/orgs/${id}`, { method: "PATCH", json: body }),
  listUsers: (f: PageQuery & { orgId?: string; status?: string; kind?: string } = {}) => call<Paged<PlatformUser>>(`/admin/users${q(f)}`),
  updateUser: (id: string, body: { name?: string; phone?: string; status?: "active" | "disabled"; isSuperAdmin?: boolean }) => call<{ user: PlatformUser }>(`/admin/users/${id}`, { method: "PATCH", json: body }),
  resetUserPassword: (id: string) => call<{ emailSent: boolean; tempPassword?: string }>(`/admin/users/${id}/reset-password`, { json: {} }),
  deleteUser: (id: string) => call<{ ok: true }>(`/admin/users/${id}`, { method: "DELETE" }),
  listAllGroups: (f: PageQuery & { orgId?: string; type?: string } = {}) => call<Paged<Group>>(`/admin/groups${q(f)}`),
  listAllRoles: (f: PageQuery & { orgId?: string; scope?: string } = {}) => call<Paged<Role>>(`/admin/roles${q(f)}`),
  platformActivity: (f: PageQuery & { orgId?: string } = {}) => call<Paged<Activity>>(`/admin/audit${q(f)}`),
  getSMTP: () => call<SMTPInfo>("/admin/settings/smtp"),
  saveSMTP: (body: { host: string; port: number; secure: boolean; username: string; password: string; from: string }) =>
    call<SMTPInfo>("/admin/settings/smtp", { method: "PUT", json: body }),
  testSMTP: (to: string, settings?: { host: string; port: number; secure: boolean; username: string; password: string; from: string }) =>
    call<{ ok: boolean; sentTo: string }>("/admin/settings/smtp/test", { json: { to, settings } }),
  getPortal: () => call<{ portal: PortalSettings; publicOrg: { id: string; name: string; slug: string; members: number } }>("/admin/settings/portal"),
  savePortal: (body: PortalSettings) => call<{ portal: PortalSettings; publicOrg: { id: string; name: string; slug: string; members: number } }>("/admin/settings/portal", { method: "PUT", json: body }),
  getSecurity: () => call<{ policy: SecurityPolicy; defaults: SecurityPolicy }>("/admin/settings/security"),
  saveSecurity: (body: SecurityPolicy) => call<{ policy: SecurityPolicy; defaults: SecurityPolicy }>("/admin/settings/security", { method: "PUT", json: body }),

  /* ---------- organization scoped ---------- */
  overview: (orgId: string) => call<{ org: OrgSummary; membersByRole: { roleId: string; name: string; count: number }[]; permissions: string[] }>(`/orgs/${orgId}/overview`),
  members: (orgId: string, f: PageQuery & { roleId?: string; groupId?: string; status?: string } = {}) => call<Paged<Member>>(`/orgs/${orgId}/members${q(f)}`),
  addMember: (orgId: string, body: { name: string; email: string; phone?: string; roleIds: string[]; groupIds: string[] }) =>
    call<AddMemberResult>(`/orgs/${orgId}/members`, { json: body }),
  updateMember: (orgId: string, userId: string, body: { roleIds?: string[]; groupIds?: string[]; status?: "active" | "suspended" }) =>
    call<{ member: Member }>(`/orgs/${orgId}/members/${userId}`, { method: "PATCH", json: body }),
  removeMember: (orgId: string, userId: string) => call<{ ok: true }>(`/orgs/${orgId}/members/${userId}`, { method: "DELETE" }),
  resetMemberPassword: (orgId: string, userId: string) => call<{ emailSent: boolean; tempPassword?: string }>(`/orgs/${orgId}/members/${userId}/reset-password`, { json: {} }),
  roles: (orgId: string, f: PageQuery & { scope?: string } = {}) => call<Paged<Role>>(`/orgs/${orgId}/roles${q(f)}`),
  allRoles: (orgId: string) => call<Paged<Role>>(`/orgs/${orgId}/roles?all=1`),
  permissions: (orgId: string) => call<{ permissions: Permission[] }>(`/orgs/${orgId}/permissions`),
  createRole: (orgId: string, body: { name: string; description?: string; permissions: string[] }) => call<{ role: Role }>(`/orgs/${orgId}/roles`, { json: body }),
  updateRole: (orgId: string, roleId: string, body: { name?: string; description?: string; permissions?: string[] }) =>
    call<{ role: Role }>(`/orgs/${orgId}/roles/${roleId}`, { method: "PATCH", json: body }),
  deleteRole: (orgId: string, roleId: string) => call<{ ok: true }>(`/orgs/${orgId}/roles/${roleId}`, { method: "DELETE" }),
  groups: (orgId: string, f: PageQuery & { type?: string } = {}) => call<Paged<Group>>(`/orgs/${orgId}/groups${q(f)}`),
  allGroups: (orgId: string) => call<Paged<Group>>(`/orgs/${orgId}/groups?all=1`),
  group: (orgId: string, groupId: string) => call<{ group: Group; members: Member[] }>(`/orgs/${orgId}/groups/${groupId}`),
  createGroup: (orgId: string, body: { name: string; type: string; description?: string }) => call<{ group: Group }>(`/orgs/${orgId}/groups`, { json: body }),
  updateGroup: (orgId: string, groupId: string, body: { name?: string; type?: string; description?: string }) =>
    call<{ group: Group }>(`/orgs/${orgId}/groups/${groupId}`, { method: "PATCH", json: body }),
  deleteGroup: (orgId: string, groupId: string) => call<{ ok: true }>(`/orgs/${orgId}/groups/${groupId}`, { method: "DELETE" }),
  addGroupMembers: (orgId: string, groupId: string, userIds: string[]) => call<{ group: Group; members: Member[] }>(`/orgs/${orgId}/groups/${groupId}/members`, { json: { userIds } }),
  removeGroupMember: (orgId: string, groupId: string, userId: string) => call<{ ok: true }>(`/orgs/${orgId}/groups/${groupId}/members/${userId}`, { method: "DELETE" }),
  activity: (orgId: string, f: PageQuery = {}) => call<Paged<Activity>>(`/orgs/${orgId}/audit${q(f)}`),

  /* ---------- LMS settings (branding) ---------- */
  branding: (orgId: string) => call<BrandingInfo>(`/orgs/${orgId}/branding`),
  saveBranding: (orgId: string, body: { namePart1: string; namePart2: string; themeColor: string }) => call<BrandingInfo>(`/orgs/${orgId}/branding`, { method: "PUT", json: body }),
  uploadLogo: (orgId: string, file: File) => upload<BrandingInfo>(`/orgs/${orgId}/branding/logo`, file, "image/png"),
  uploadFavicon: (orgId: string, file: File) => upload<BrandingInfo>(`/orgs/${orgId}/branding/favicon`, file, "image/x-icon"),
  removeAsset: (orgId: string, asset: "logo" | "favicon") => call<BrandingInfo>(`/orgs/${orgId}/branding/${asset}`, { method: "DELETE" }),
};
