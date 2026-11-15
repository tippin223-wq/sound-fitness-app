export type GoalRealismInput = {
  currentWeightLb: number | null;
  targetWeightLb: number | null;
  days: number;
  muscleGainLb?: number;
  fatLossLb?: number;
};

/**
 * Editorial difficulty scale, not an outcome probability.
 * Loss uses the user's requested static 500 kcal/day reference (3500 kcal/lb).
 * Gain uses a conservative 0.3 lb/week comparison, informed by aggregate lean-mass
 * gains in https://pmc.ncbi.nlm.nih.gov/articles/PMC7068252/ (not pure muscle or
 * a personalized prediction). Dynamic weight change differs from either reference.
 */
export function goalRealism(input: GoalRealismInput) {
  const { currentWeightLb, targetWeightLb, days } = input;
  if (currentWeightLb === null || targetWeightLb === null ||
      !Number.isFinite(currentWeightLb) || !Number.isFinite(targetWeightLb) ||
      currentWeightLb <= 0 || targetWeightLb <= 0 || !Number.isFinite(days) || days <= 0) return null;

  const weeks = days / 7;
  const weightChange = targetWeightLb - currentWeightLb;
  const muscle = Math.max(0, input.muscleGainLb || 0);
  const fat = Math.max(0, input.fatLossLb || 0);
  // A net-zero scale target must not hide a demanding recomposition goal.
  const loss = Math.max(fat, -weightChange, 0);
  const gain = Math.max(muscle, weightChange, 0);
  const lossReference = weeks * 500 * 7 / 3500;
  const gainReference = weeks * 0.3;
  // Use the more demanding pace rather than adding two difficulty penalties.
  const demand = Math.max(loss / lossReference, gain / gainReference);
  const score = Math.max(1, Math.min(10, Math.round(1 + 5 * demand)));
  const label = score <= 3 ? "Lighter challenge" : score <= 5 ? "Moderate challenge" : score <= 7 ? "Demanding" : "Very ambitious";
  return {score, label, lossPerWeek: loss / weeks, gainPerWeek: gain / weeks, lossReference, gainReference, weeks};
}
