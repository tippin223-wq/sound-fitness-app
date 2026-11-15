type Question = {label: string; complete: boolean};
const record = (value: unknown): Record<string, unknown> => value && typeof value === "object" && !Array.isArray(value) ? value as Record<string,unknown> : {};
const text = (value: unknown) => typeof value === "string" && value.trim().length > 0;
const list = (value: unknown): string[] => Array.isArray(value) ? value.filter((item): item is string => text(item)) : [];
const score = (value: unknown, min = 0) => (typeof value === "number" || text(value)) && Number.isFinite(Number(value)) && Number(value) >= min && Number(value) <= 10;
const positive = (value: unknown) => (typeof value === "number" || text(value)) && Number.parseFloat(String(value)) > 0;
const question = (label: string, complete: unknown): Question => ({label, complete: Boolean(complete)});

/** These are the current profile questions, not legacy planning fields. */
export function profileQuestionRows(input: unknown) {
  const p = record(input), lifestyle = record(p.lifestyleConstraints), nutrition = record(p.nutritionDirection), app = record(p.appPersonalization), care = record(p.trainingRegressions);
  const locations = list(p.trainingLocations).length + (Array.isArray(p.additionalTrainingLocations) ? p.additionalTrainingLocations.filter(item => text(record(item).id) && text(record(item).type)).length : 0);
  const areas = list(care.areas), levels = record(care.areaCareLevels);
  const careComplete = care.noAreasOfConcern === true || (areas.length > 0 && areas.every(area => score(levels[area], 1)));
  const styles = list(p.trainingStyles).filter(style => ["Heavy Strength", "Muscle Building", "Athletic", "Calisthenics", "Mobility First", "Conditioning", "Olympic Lifting", "Powerlifting", "Running", "CrossFit/HIIT", "Rehab/Correctives", "Circuit Training", "Cycling", "Pilates"].includes(style));
  const coaching = list(p.previousCoaching).filter(value => ["Online Programs", "Personal Trainer", "Sports Coach", "Athletic Coaching", "Physical Therapy", "Group Fitness", "Group Fitness Classes", "No previous coaching"].includes(value));
  const restrictionValues = ["No dietary restrictions", "Food allergies", "Gluten-free", "Dairy-free", "Vegetarian", "Vegan", "Religious / cultural", "Other dietary restrictions"];
  const activeCircumstances = Array.isArray(p.specialCircumstances) ? p.specialCircumstances.filter(item => !["travel", "sleep-disruption", "senior-support", "manual-labor", "sport-season", "surgery-history"].includes(String(record(item).id))) : [];
  return {
    overview: [
      question("Gender", ["male", "female"].includes(String(p.gender))),
      question("Birthday / Age", text(p.birthday) && /^\d{4}-\d{2}-\d{2}$/.test(String(p.birthday)) && Number.isFinite(Date.parse(String(p.birthday)))),
      question("Composition", positive(p.height) && positive(p.currentWeight)),
      question("Work + Occupation", text(p.occupation) && (list(lifestyle.workHours).length > 0 || text(lifestyle.workSchedule))),
      question("Sleep Window", list(lifestyle.sleepHours).length > 0 || text(lifestyle.sleepWindow)),
      question("Children + Family", p.noChildcareObligations === true || list(lifestyle.childcareHours).length > 0),
      question("Location + Phone", p.preferNotToAnswerContact === true || text(p.state) && text(p.city) && text(p.phone)),
      question("Emergency Contact", p.noEmergencyContact === true || text(p.emergencyContactName) && text(p.emergencyContactPhone)),
    ],
    readiness: [
      question("Current Experience Level", ["Beginner", "Returning", "Intermediate", "Advanced", "Competitive Athlete"].includes(String(p.experienceLevel))),
      question("Consistency History", ["Brand New", "On/Off Training", "Some Consistency", "Consistent for 1+ Years", "Consistent for 1–4 Years", "Long-Term Lifter", "Consistent for 5+ Years"].includes(String(p.consistencyHistory))),
      question("Familiarity Areas", list(p.familiarityAreas).some(value => ["Strength Training", "Hypertrophy", "Olympic Lifting", "Powerlifting", "Calisthenics", "Sports Performance", "Running", "Mobility/Yoga", "CrossFit/HIIT", "Rehab/Correctives"].includes(value))),
      question("Preferred Training Style", styles.length > 0),
      question("Previous Experience with Coaching", coaching.length > 0),
      question("Benchmarks", p.noBenchmarks === true || Array.isArray(p.benchmarks) && p.benchmarks.some(item=>positive(record(item).current))),
      question("Training Locations", locations > 0),
      question("Areas to go easy on", careComplete),
      question("Movements to avoid", list(care.movements).length > 0),
      question("Preferred adjustments", list(care.adjustments).length > 0),
      question("Special Circumstances", activeCircumstances.length > 0 || p.noSpecialCircumstances === true),
    ],
    nutrition: [
      question("Dietary Restrictions", list(nutrition.dietPreferences).some(value => restrictionValues.includes(value))),
      question("Fasting Periods", nutrition.fastingStatus === "No" || (Array.isArray(nutrition.fastingPeriods) ? nutrition.fastingPeriods.length > 0 : ["Yes", "Sometimes"].includes(String(nutrition.fastingStatus)))),
    ],
    coachApp: [
      question("Intensity Preference", score(p.trainingIntensity, 1)),
      question("Coaching Tone", text(app.coachingTone)),
      question("Exercise Variety", text(p.exerciseVarietyPreference)),
      question("Cardio Priority", score(p.cardioPriority)),
      question("Mobility Priority", score(p.mobilityPriority)),
      question("Preferred Cardio Methods", [...list(p.cardioPreferences), p.cardioPreference].some(value => ["Walking", "Running", "Cycling", "Rowing", "HIIT", "Sports", "Hiking", "Low Impact"].includes(String(value)))),
    ],
  };
}
export function currentProfileRowCompletion(profile: unknown) {
  const rows = profileQuestionRows(profile);
  return Object.fromEntries(Object.entries(rows).map(([key, questions]) => [key, Math.round(questions.filter(question => question.complete).length / questions.length * 100)])) as Record<keyof typeof rows, number>;
}
