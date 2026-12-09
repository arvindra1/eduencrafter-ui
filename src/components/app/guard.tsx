"use client";

import Link from "next/link";
import { Lock } from "lucide-react";
import { canSee } from "@/lib/nav";
import { useSession } from "./session";

/**
 * Renders children only if the user may open the page: `perm` in the active org ("super" = super
 * administrators only) or any of `anyPerm`. Super administrators work outside organizations and pass every check.
 */
export function Guard({ perm, anyPerm, children }: { perm?: string; anyPerm?: string[]; children: React.ReactNode }) {
  const { session } = useSession();
  const ok = session.isSuperAdmin || (!!session.activeOrg && canSee({ perm, anyPerm }, session));
  if (ok) return <>{children}</>;
  return (
    <div className="mx-auto grid max-w-md place-items-center py-20 text-center">
      <span className="grid size-16 place-items-center rounded-2xl bg-red-500/10 text-red-500">
        <Lock className="size-8" />
      </span>
      <h2 className="mt-5 font-display text-xl font-extrabold">You don&apos;t have access to this page</h2>
      <p className="mt-2 text-sm text-muted">Ask an administrator of {session.activeOrg?.name ?? "your organization"} for access, or switch organization from the top bar.</p>
      <Link href="/dashboard" className="mt-6 rounded-full bg-brand-gradient px-5 py-2.5 text-sm font-bold text-white">Back to dashboard</Link>
    </div>
  );
}
