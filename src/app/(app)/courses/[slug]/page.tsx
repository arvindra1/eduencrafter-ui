import { Suspense } from "react";
import { ComingSoon } from "@/components/app/coming-soon";

// Course player is not built yet; this keeps "Resume" links working.
export function generateStaticParams() {
  return ["cloud-computing-architect", "devops-kubernetes-masterclass", "ai-machine-learning-engineering"].map((slug) => ({ slug }));
}

export default function Page() {
  return (
    <Suspense>
      <ComingSoon />
    </Suspense>
  );
}
