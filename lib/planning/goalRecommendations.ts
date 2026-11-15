import { goalAdvice, type GoalState } from "./goals";
import { profileTrainingExperience, type RecommendationProfile } from "./recommendation";
import { trainingAreaCareContext, type TrainingAreaPreferences } from "../trainingAreaCare";

export type GoalRecommendation = {title: string; detail: string; question?: number; profile?: boolean};

export function goalRecommendations(profile: Record<string, unknown>, goals: Partial<GoalState>): GoalRecommendation[] {
  const items: GoalRecommendation[] = [];
  items.push(!goals.goalTitle?.trim() || !goals.goalDeadline ? {
    title: "Define the finish line", detail: "Give this goal a name, a review date, and an outcome you can check against your progress.", question: 0,
  } : {title: "Make success measurable", detail: `Review “${goals.goalTitle}” on ${goals.goalDeadline}. Use the targets below to decide whether you reached it.`, question: 2});
  const primary = goals.planDirections?.[0];
  items.push(primary ? {title: `${primary} direction`, detail: goalAdvice[primary], question: 1} : {
    title: "Choose a primary direction", detail: "Choose the outcome that matters most. Add a second priority only if it supports that goal.", question: 1,
  });
  const experience = profileTrainingExperience(profile as RecommendationProfile).level;
  items.push({title: "Check your weekly commitment", detail: experience ? `Your profile reports ${experience.toLowerCase()} experience. Review the weekly session and set targets against the time you can consistently commit.` : "Add your training experience in Profile, then review a weekly session and set target that fits your availability.", question: 4});
  const precautions = trainingAreaCareContext(profile.trainingRegressions as TrainingAreaPreferences | undefined);
  if (precautions.length) items.push({title: "Carry your precautions into this goal", detail: precautions.join(" "), profile: true});
  const nutrition = profile.nutritionDirection && typeof profile.nutritionDirection === "object" ? profile.nutritionDirection as Record<string, unknown> : {};
  const fasting = nutrition.fastingStatus === "Yes" || nutrition.fastingStatus === "Sometimes";
  items.push({title: "Include nutrition in the target", detail: fasting ? "You recorded fasting periods. Review your daily nutrition and water targets with that schedule in mind; no targets are calculated from fasting alone." : "Review daily nutrition and water targets alongside training. Optional fields can stay blank until you have a target you intend to follow.", question: 5});
  return items;
}
