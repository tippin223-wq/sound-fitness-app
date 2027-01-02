import {
  assertPlanEditor,
  assignmentTemplateIssue,
  getActiveWorkoutSessionContext,
  requireValidWorkoutPlans,
  type PlanEditor,
  type LocalPlanDay,
} from "../localData/workoutPlanData";
import {
  readWorkoutBuilderTemplates,
  resolveUniqueSavedWorkoutTemplate,
  workoutTemplateContentVersion,
} from "../localData/workoutBuilderData";
import { addMuscleBuildingE } from "../programs/muscleBuildingFifth";
import {
  applyWorkoutChanges,
  parseWorkoutChanges,
  workoutChangesBetween,
} from "../programs/workoutSlots";
import { workoutVariations } from "../programs/workoutVariations";
import { withProgramCalendarSchedule } from "../programs/programCalendarSchedule";
import { materializeProgramSchedule } from "../programs/materializeProgramSchedule";
import {
  parsePlanGuardrails,
  planGuardrails,
} from "../programs/planGuardrails";
import { exerciseLibrary } from "../training/exerciseLibrary";
import type { SharedProgram } from "../programs/types";
import { readWorkoutCompletionEvidence } from "./logs";
import {
  parseWeeklyWorkoutSchedule,
  weeklyWorkoutScheduleReady,
} from "./weeklyWorkoutSchedule";
import { validatePlanningImport } from "./importValidation";
import { planningKeys, writePlanningValues } from "./store";

// The previous scheduler accepted A twice alongside B, C and D. Repair only
// this exact legacy booking pattern, never a normal four-day or custom plan.
export function upgradeMuscleBuilding(base: SharedProgram, editor: PlanEditor) {
  assertPlanEditor(editor);
  const plans = requireValidWorkoutPlans();
  const plan = plans.find((p) => p.id === editor.displayedPlan?.id);
  const settings = plan?.settings;
  if (
    !plan ||
    plan.status !== "active" ||
    base.id !== "muscle-building" ||
    settings?.catalogProgramId !== base.id ||
    Number(settings.catalogProgramVersion || 1) !== base.version ||
    settings.programType !== "Strength" ||
    (settings.customProgram && settings.customProgram !== "null")
  )
    return false;
  const slots = parseWeeklyWorkoutSchedule(settings.weeklyWorkoutSchedule);
  if (
    slots.length !== 5 ||
    JSON.parse(settings.weeklyWorkoutSchedule!).length !== 5
  )
    return false;
  const program = applyWorkoutChanges(
    base,
    parseWorkoutChanges(settings.workoutChanges),
  );
  const letters = workoutVariations(program);
  if (
    slots
      .map((slot) => letters[slot.workoutId])
      .sort()
      .join("") !== "AABCD"
  )
    return false;
  const expanded = addMuscleBuildingE(program);
  if (expanded === program) return false;
  const extra = expanded.activities.find(
    (a) => a.week === 1 && a.kind === "workout" && a.day === 7,
  )!;
  const duplicate = slots.filter((slot) => letters[slot.workoutId] === "A")[1];
  const updatedSlots = slots.map((slot) =>
    slot === duplicate ? { ...slot, workoutId: extra.id } : slot,
  );
  if (!weeklyWorkoutScheduleReady(updatedSlots, expanded)) return false;
  const originalDay = plan.days.find((day) => day.dayOfWeek === duplicate.day);
  const matches = originalDay?.assignments.filter(
    (a) =>
      a.time === duplicate.time &&
      a.templateId?.startsWith("program-workout-") &&
      a.templateTitle === base.title + " · Workout A",
  );
  if (matches?.length !== 1) return false;
  const original = matches[0];
  if (
    assignmentTemplateIssue(
      original,
      resolveUniqueSavedWorkoutTemplate(original.templateId),
    )
  ) {
    throw new Error(
      "The repeated Workout A has changed. Review the saved workout before replacing it.",
    );
  }
  const active = getActiveWorkoutSessionContext();
  const completed = new Set(
    readWorkoutCompletionEvidence().map((log) => log.assignmentId),
  );
  // Never remove a dated booking during a scheduling upgrade.
  if (
    settings.programDurationWeeks &&
    settings.programDurationWeeks !== expanded.weeks
  )
    return false;
  const calendar = withProgramCalendarSchedule(plan, expanded.weeks);
  const now = new Date().toISOString();
  const guards = parsePlanGuardrails(settings.planGuardrails);
  const [{ template }] = materializeProgramSchedule(
    expanded,
    [{ ...duplicate, workoutId: extra.id }],
    {},
    {},
    exerciseLibrary,
    (name) => {
      const e = exerciseLibrary.find((item) => item.name === name);
      return e ? { libraryId: e.id } : null;
    },
    () => crypto.randomUUID(),
    now,
    planGuardrails
      .filter((g) => guards.includes(g.id))
      .map((g) => g.description),
  );
  const version = workoutTemplateContentVersion(template);
  let updated = 0;
  function replace(day: LocalPlanDay): LocalPlanDay {
    const target = day.assignments.find(
      (a) =>
        (a.id === original.id ||
          a.id.startsWith(original.id + ":program-week-")) &&
        a.templateId === original.templateId &&
        a.templateTitle === original.templateTitle,
    );
    if (
      !target ||
      completed.has(target.id) ||
      active?.assignmentId === target.id
    )
      return day;
    updated++;
    return {
      ...day,
      title: day.title?.replace(/\bWorkout A\b/, "Workout E"),
      assignments: day.assignments.map((a) =>
        a !== target
          ? a
          : {
              ...a,
              templateId: template.id,
              templateTitle: template.title,
              templateExerciseCount: template.exercises.length,
              templateContentVersion: version,
              updatedAt: now,
            },
      ),
    };
  }
  const next = {
    ...calendar,
    days: calendar.days.map(replace),
    programDays: calendar.programDays?.map(replace),
    updatedAt: now,
    settings: {
      ...settings,
      programDurationWeeks: expanded.weeks,
      weeklyWorkoutSchedule: JSON.stringify(updatedSlots),
      workoutChanges: JSON.stringify(workoutChangesBetween(base, expanded)),
    },
  };
  if (!updated) return false;
  const values = {
    [planningKeys.plans]: plans.map((p) => (p.id === plan.id ? next : p)),
    [planningKeys.templates]: [...readWorkoutBuilderTemplates(), template],
  };
  if (validatePlanningImport(values))
    throw new Error(
      "Review the saved Muscle Building plan before adding Workout E. Your schedule was preserved.",
    );
  writePlanningValues(values);
  return true;
}
