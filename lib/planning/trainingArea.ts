import type { LocalWeeklyPlan } from "../localData/workoutPlanData";
import type { LocalWorkoutBuilderTemplate } from "../localData/workoutBuilderData";
import { workoutPlanType } from "../programs/planType";
import { allPlanDays } from "../programs/programCalendarSchedule";
import { exerciseLibrarySection } from "../training/exerciseLibrarySections";
import type { PlanningLog } from "./logs";

export type WorkoutArea = "Strength" | "Cardio" | "Recovery";

// Prefer the saved assignment over individual movements. A strength session
// can include cardio intervals and mobility work in its warm-up.
export function trainingAreaIndex(plans: LocalWeeklyPlan[]) {
  const byPlan = new Map<string, string>();
  const byAssignment = new Map<string, string>();
  const byTemplate = new Map<string, Set<string>>();
  for (const plan of plans) {
    const area = workoutPlanType(plan);
    byPlan.set(plan.id, area);
    for (const day of allPlanDays(plan))
      for (const assignment of day.assignments) {
        byAssignment.set(assignment.id, area);
        if (!assignment.templateId) continue;
        const areas =
          byTemplate.get(assignment.templateId) ?? new Set<string>();
        areas.add(area);
        byTemplate.set(assignment.templateId, areas);
      }
  }
  function standalone(
    exercises: { id: string; name: string; pattern?: string }[],
  ) {
    const types = exercises.map(exerciseLibrarySection);
    if (types.includes("Strength") || !types.length) return "Strength";
    return types.includes("Cardio") ? "Cardio" : "Recovery";
  }
  return {
    log(log: PlanningLog) {
      const linked =
        (log.planId && byPlan.get(log.planId)) ||
        (log.assignmentId && byAssignment.get(log.assignmentId));
      if (linked) return linked;
      const areas = log.templateId && byTemplate.get(log.templateId);
      if (areas && areas.size === 1) return [...areas][0];
      return standalone(
        Array.isArray(log.entries)
          ? log.entries.map((e) => ({
              id: typeof e?.exerciseId === "string" ? e.exerciseId : "",
              name: e?.exerciseName || "",
              pattern: e?.pattern,
            }))
          : [],
      );
    },
    strengthTemplate(template: LocalWorkoutBuilderTemplate) {
      if (!template || !Array.isArray(template.exercises) || template.exercises.some(e=>typeof e?.id!=="string")) return false;
      const areas = byTemplate.get(template.id);
      return areas
        ? areas.has("Strength")
        : standalone(template.exercises) === "Strength";
    },
  };
}
