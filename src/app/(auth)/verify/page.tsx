import type { Metadata } from "next";
import { VerifyForm } from "./verify-form";

export const metadata: Metadata = { title: "Verify code" };

export default function VerifyPage() {
  return <VerifyForm />;
}
