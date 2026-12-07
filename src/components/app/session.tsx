"use client";

import { createContext, useContext } from "react";
import type { User } from "@/lib/auth-api";

export const SessionContext = createContext<User | null>(null);

/** Signed-in user, available anywhere inside the app shell. */
export function useUser(): User {
  const u = useContext(SessionContext);
  if (!u) throw new Error("useUser must be used inside <AppShell>");
  return u;
}

export const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
