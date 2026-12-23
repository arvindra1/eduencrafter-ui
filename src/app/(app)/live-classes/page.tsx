import type { Metadata } from "next";
import { LiveClassesPage } from "@/components/app/live/live-classes-page";

export const metadata: Metadata = { title: "Live Classes & Chat" };

export default function Page() {
  return <LiveClassesPage />;
}
