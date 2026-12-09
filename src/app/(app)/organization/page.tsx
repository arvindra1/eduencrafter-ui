import { Suspense } from "react";
import { Guard } from "@/components/app/guard";
import { Loading } from "@/components/app/kit";
import { OrganizationPage } from "@/components/app/organization/organization-page";
import { ORG_PAGE_PERMS } from "@/lib/nav";

export const metadata = { title: "Organization" };

export default function Page() {
  return (
    <Guard anyPerm={ORG_PAGE_PERMS}>
      <Suspense fallback={<Loading />}>
        <OrganizationPage />
      </Suspense>
    </Guard>
  );
}
