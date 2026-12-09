"use client";

import { createContext, useContext } from "react";
import type { SessionInfo, User } from "@/lib/auth-api";

export type SessionCtx = {
  session: SessionInfo;
  refresh: () => Promise<void>;
  switchOrg: (orgId: string) => Promise<void>;
  /** Replace the session (e.g. after saving preferences) without another request. */
  setSession: (s: SessionInfo) => void;
};

export const SessionContext = createContext<SessionCtx | null>(null);

export function useSession(): SessionCtx {
  const s = useContext(SessionContext);
  if (!s) throw new Error("useSession must be used inside <AppShell>");
  return s;
}

/** Signed-in user, available anywhere inside the app shell. */
export function useUser(): User {
  return useSession().session.user;
}

/** True when the user holds `perm` in the active organization (super admins always do). */
export function useCan() {
  const { session } = useSession();
  return (perm: string) => session.isSuperAdmin || session.permissions.includes(perm);
}

export const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
