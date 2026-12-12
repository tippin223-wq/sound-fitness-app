import { notFound } from "next/navigation";
import PlanPreview from "./PlanPreview";

export const metadata = {
  title: "Plan preview",
  robots: { index: false, follow: false },
};

export default function PlanPreviewPage() {
  if (process.env.NODE_ENV !== "development" && process.env.VERCEL_ENV !== "preview") {
    notFound();
  }
  return <PlanPreview />;
}
