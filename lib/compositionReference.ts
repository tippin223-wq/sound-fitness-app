/** Average-based starting references, not measured body composition.
 * Fat: rounded NHANES adult means (men 28.1%, women 40.0%).
 * https://pubmed.ncbi.nlm.nih.gov/19812179/
 * Muscle: MRI study means (men 38.4%, women 30.6% of body weight;
 * absolute means 33 kg and 21 kg). https://pubmed.ncbi.nlm.nih.gov/10904038/
 * Unspecified gender uses the midpoint of the two reference groups.
 */
export function compositionDefaultParameters(gender?: string) {
  const group = gender?.toLowerCase();
  return {
    muscleRatio: group === "male" ? .384 : group === "female" ? .306 : .345,
    referenceKg: group === "male" ? 33 : group === "female" ? 21 : 27,
    bodyFat: group === "male" ? 28 : group === "female" ? 40 : 34,
  };
}

export function compositionReference({ currentWeight, muscleMass, bodyFat, unit, gender }: {
  currentWeight: string; muscleMass: string; bodyFat: string; unit: "lb" | "kg"; gender?: string;
}) {
  const {muscleRatio, referenceKg, bodyFat: fatDefault} = compositionDefaultParameters(gender);
  const weight = Number(currentWeight);
  const muscleDefault = Number.isFinite(weight) && weight > 0 ? weight * muscleRatio : referenceKg * (unit === "lb" ? 2.2046226218 : 1);
  const muscleEstimated = !muscleMass.trim();
  const fatEstimated = !bodyFat.trim();
  return {
    muscleMass: muscleEstimated ? String(Number(muscleDefault.toFixed(1))) : muscleMass,
    bodyFat: fatEstimated ? String(fatDefault) : bodyFat,
    muscleEstimated,
    fatEstimated,
  };
}

export type CompositionReference = ReturnType<typeof compositionReference> & { currentWeight: string; unit: "lb" | "kg" };

export function profileCompositionReference(profile: Record<string, unknown>): CompositionReference {
  const text = (value: unknown) => typeof value === "string" ? value : "";
  const preferences = profile.appPersonalization && typeof profile.appPersonalization === "object" ? profile.appPersonalization as Record<string, unknown> : {};
  const unit = preferences.preferredUnitSystem === "kg" ? "kg" : "lb";
  const currentWeight = text(profile.currentWeight) || text(profile.weight);
  return { ...compositionReference({ currentWeight, muscleMass: text(profile.muscleMass), bodyFat: text(profile.bodyFat), unit, gender: text(profile.gender) }), currentWeight, unit };
}

export function validCompositionReference(value: unknown): value is CompositionReference {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const reference = value as CompositionReference;
  return [reference.currentWeight, reference.muscleMass, reference.bodyFat].every(item => typeof item === "string" && (item === "" || (Number.isFinite(Number(item)) && Number(item) > 0))) &&
    Number(reference.bodyFat) < 100 && (reference.unit === "lb" || reference.unit === "kg") && typeof reference.muscleEstimated === "boolean" && typeof reference.fatEstimated === "boolean";
}

/** Keep the origin of the goal's reference visible after completion. */
export function compositionGoalRows(reference: CompositionReference, muscleGainLb: number, fatLossLb: number): [string, string][] {
  const round = (value: number) => Number(value.toFixed(1));
  const conversion = reference.unit === "kg" ? 2.2046226218 : 1;
  const rows: [string, string][] = [
    ["Starting muscle mass", `${reference.muscleMass} ${reference.unit}${reference.muscleEstimated ? " (default)" : ""}`],
    ["Starting body fat", `${reference.bodyFat}%${reference.fatEstimated ? " (default)" : ""}`],
  ];
  const weight = Number(reference.currentWeight), muscle = Number(reference.muscleMass);
  const muscleGoal = muscle + muscleGainLb / conversion;
  const fatGoal = weight * Number(reference.bodyFat) / 100 - fatLossLb / conversion;
  const goalWeight = weight + (muscleGainLb - fatLossLb) / conversion;
  if (weight > 0 && muscle > 0 && muscleGoal <= goalWeight && fatGoal >= 0 && muscleGoal + fatGoal <= goalWeight) {
    rows.push(["Projected muscle mass", `~${round(muscleGoal)} ${reference.unit}${reference.muscleEstimated ? " (started from default)" : ""}`]);
    rows.push(["Projected fat mass", `~${round(fatGoal)} ${reference.unit}${reference.fatEstimated ? " (started from default)" : ""}`]);
    rows.push(["Projected body fat", `~${round(fatGoal / goalWeight * 100)}%${reference.fatEstimated ? " (started from default)" : ""}`]);
  }
  return rows;
}
