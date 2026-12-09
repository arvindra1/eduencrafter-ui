import { Guard } from "@/components/app/guard";
import { PortalSettings } from "@/components/app/settings/portal-settings";

export const metadata = { title: "Portal Settings" };

export default function Page() {
  return (
    <Guard perm="super">
      <PortalSettings />
    </Guard>
  );
}
