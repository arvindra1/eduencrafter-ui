import { Suspense } from "react";
import { AppShell } from "@/components/app/app-shell";

// AppShell reads the URL (usePathname), which must sit inside <Suspense> for dynamic routes.
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <Suspense fallback={<div className="min-h-dvh" />}>
      <AppShell>{children}</AppShell>
    </Suspense>
  );
}
