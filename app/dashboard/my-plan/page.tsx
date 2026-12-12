import { redirect } from "next/navigation";
import { ROUTES } from "@/lib/routes";

export default function RetiredMyPlanPage() {
  redirect(ROUTES.dashboard.trainingPlans);
}
