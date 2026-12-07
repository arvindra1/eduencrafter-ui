"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeft, Construction } from "lucide-react";
import { allNavItems } from "@/lib/nav";

/** Placeholder for sections that are not built yet, so every sidebar link works. */
export function ComingSoon() {
  const pathname = usePathname();
  const item = allNavItems.find((n) => pathname.startsWith(n.href));
  const Icon = item?.icon ?? Construction;
  return (
    <div className="mx-auto grid max-w-xl place-items-center py-16 text-center">
      <motion.div initial={{ scale: 0.6, rotate: -10, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 200, damping: 14 }} className="relative">
        <span className="absolute inset-0 animate-pulse-ring rounded-3xl bg-brand/30" />
        <span className="relative grid size-20 place-items-center rounded-3xl bg-brand-gradient text-white shadow-xl">
          <Icon className="size-9" />
        </span>
      </motion.div>
      <h2 className="mt-6 font-display text-2xl font-extrabold">{item?.label ?? "This section"} is coming soon</h2>
      <p className="mt-2 text-muted">We&apos;re building this part of the portal. Your dashboard has everything you need for now.</p>
      <Link href="/dashboard" className="mt-6 inline-flex items-center gap-2 rounded-full bg-accent-gradient px-5 py-2.5 text-sm font-bold text-white shadow-lg">
        <ArrowLeft className="size-4" /> Back to dashboard
      </Link>
    </div>
  );
}
