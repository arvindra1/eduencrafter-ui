import { Guard } from "@/components/app/guard";
import { GlobalSettings } from "@/components/app/settings/global-settings";

export const metadata = { title: "Global Settings" };

export default function Page() {
  return (
    <Guard perm="super">
      <GlobalSettings />
    </Guard>
  );
}
