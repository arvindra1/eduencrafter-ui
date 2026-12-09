import { Suspense } from "react";
import { Guard } from "@/components/app/guard";
import { Loading } from "@/components/app/kit";
import { OrgView } from "@/components/app/organization/org-view";

export const metadata = { title: "Organization" };

export default function Page() {
  return (
    <Guard perm="super">
      <Suspense fallback={<Loading />}>
        <OrgView />
      </Suspense>
    </Guard>
  );
}
