import { Guard } from "@/components/app/guard";
import { LmsSettings } from "@/components/app/settings/lms-settings";

export const metadata = { title: "LMS Settings" };

export default function Page() {
  return (
    <Guard perm="org.settings">
      <LmsSettings />
    </Guard>
  );
}
