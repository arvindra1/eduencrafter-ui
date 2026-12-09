import type { Metadata } from "next";
import { SelectOrg } from "./select-org";

export const metadata: Metadata = { title: "Choose organization" };

export default function SelectOrgPage() {
  return <SelectOrg />;
}
