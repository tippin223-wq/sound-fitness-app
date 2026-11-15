export type CalorieSuggestionInput = {
  weightLb: number | null;
  goalWeightLb: number | null;
  heightCm: number | null;
  age: number | null;
  gender: string;
  days: number;
  directions: string[];
};

/** Editable starting estimate, not a dynamic weight-loss forecast. */
export function goalCalorieSuggestion(input: CalorieSuggestionInput) {
  const {weightLb, goalWeightLb, heightCm, age, days, directions} = input;
  const gender = input.gender.trim().toLowerCase();
  if (weightLb === null || goalWeightLb === null || heightCm === null || age === null ||
      ![weightLb, goalWeightLb, heightCm, age, days].every(Number.isFinite) ||
      weightLb <= 0 || goalWeightLb <= 0 || heightCm < 120 || heightCm > 230 ||
      age < 20 || age > 78 || days <= 0 || !directions.length ||
      !["male", "female"].includes(gender)) return null;

  const resting = 10 * weightLb / 2.2046226218 + 6.25 * heightCm - 5 * age + (gender === "male" ? 5 : -161);
  // Activity factor is explicitly disclosed in the UI, not inferred from planned workouts.
  const maintenance = resting * 1.4;
  const desiredAdjustment = (goalWeightLb - weightLb) * 3500 / days;
  const losingFat = directions.includes("Lose Fat");
  const gainingMuscle = directions.includes("Build Muscle");
  let adjustment = 0;
  if (desiredAdjustment < 0 && losingFat) adjustment = Math.max(-500, desiredAdjustment);
  if (desiredAdjustment > 0 && gainingMuscle) adjustment = Math.min(250, desiredAdjustment);
  const floor = Math.max(resting, gender === "male" ? 1500 : 1200);
  const calories = Math.ceil(Math.max(floor, maintenance + adjustment) / 50) * 50;
  return {
    calculation:{weightLb,weightKg:weightLb/2.2046226218,goalWeightLb,heightCm,age,days,sexOffset:gender === "male"?5:-161,resting,activityFactor:1.4,rawMaintenance:maintenance,desiredAdjustment,appliedAdjustment:adjustment,floor},
    calories,
    maintenance: Math.round(maintenance / 50) * 50,
    adjustment: Math.round(calories - maintenance),
    capped: Math.abs(desiredAdjustment - adjustment) >= 50,
  };
}

export type CalorieCalculation = NonNullable<ReturnType<typeof goalCalorieSuggestion>>["calculation"];
