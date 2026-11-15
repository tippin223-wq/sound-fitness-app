/** OpenPowerlifting raw, men, all events; checked 2026-11-13. Reference ceilings, not training advice. */
export const strengthTargetRecords = {
  benchTarget: { max: 782.6, kg: 355, athlete: "Julius Maddox" },
  squatTarget: { max: 1081.3, kg: 490.5, athlete: "Devonte Lewis" },
  deadliftTarget: { max: 1085.7, kg: 492.5, athlete: "Colton Engelbrecht" },
} as const;
export const strengthRecordSource = "https://www.openpowerlifting.org/records/raw";
export function dailyStrengthRecommendation(key: string): string {
  if (key === "stepsGoal") return "Build toward 7,000 steps/day. Start from your usual daily average and increase gradually.";
  if (key === "pullupTarget") return "Aim for one more controlled rep than your current best. Use assisted pull-ups while building your first rep.";
  return "Start from a recorded, controlled lift. Increase training load by 2–5% only after you can exceed your planned reps with good form.";
}
