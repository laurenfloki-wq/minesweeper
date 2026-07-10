import { Suspense } from "react";
import { Planner } from "@/components/planner/Planner";

export const metadata = { title: "Plan your project" };

export default function PlanPage() {
  return (
    <Suspense>
      <Planner />
    </Suspense>
  );
}
