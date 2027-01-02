import WorkoutHistoryView from "@/components/dashboard/WorkoutHistoryView";

export default async function WorkoutHistoryPage({
  searchParams,
}: {
  searchParams: Promise<{ area?: string }>;
}) {
  const { area } = await searchParams;
  return (
    <WorkoutHistoryView
      area={
        area === "Strength" || area === "Cardio" || area === "Recovery"
          ? area
          : undefined
      }
    />
  );
}
