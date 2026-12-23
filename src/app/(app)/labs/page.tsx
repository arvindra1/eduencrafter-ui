import type { Metadata } from "next";
import { AssessmentsPage } from "@/components/app/assessments/assessments-page";

export const metadata: Metadata = { title: "Labs" };

export default function Page() {
  return <AssessmentsPage initialType="lab" />;
}
