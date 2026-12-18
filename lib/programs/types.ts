import type {ExerciseSetTarget} from "../training/exerciseSets";
import type {ExerciseInterval} from "../training/exerciseIntervals";
export type ProgramActivity = {
  id: string; week: number; day: number; title: string;
  kind: "workout" | "recovery" | "technique" | "lesson" | "meal" | "hydration" | "review";
  points: number; prescription: string; signal: { title: string; action: string; evidence: string };
  extraMeals?: Array<{id:string;type:"Breakfast"|"Lunch"|"Dinner"|"Snack";time:string;dish:string}>;
  mealIngredients?: Record<string,import("../nutrition/mealNutrition").MealIngredient[]>;
  mealTimes?: Record<string,string>;
  hydrationOunces?: number;
  exercises?: Array<{ name: string; sets: number; reps: string; restSeconds: number; exerciseType?:import("../training/exerciseProgrammingKind").ExerciseProgrammingKind; tempo?: string; semanticModifierIds?:import("@/types").ExerciseModifierId[]; exerciseChoice?:import("./exerciseChoices").ProgramExerciseChoice; rpe?:number; distance?:number; distanceUnit?:"mi"|"km"|"m"; pace?:string; targetZone?:number; modifier?:string; intervals?:ExerciseInterval[];setTargets?:ExerciseSetTarget[] }>;
};
export type SharedProgram = {
  recoveryAreas?:import("../training/exerciseAnatomy").Area[];
  nutritionDirection?:import("../nutrition/nutritionProgramDirection").EatingDirection;
  preferredLocation?:import("./programLocation").ProgramLocationKind;
  cardioProgrammingVersion?:number;
  trainingPhases?: Array<{name:string;startWeek:number;endWeek:number;rpe:number;focus:string}>;
  id: string; version: number; title: string; category: string; goal: string;
  weeks: number; sessionsPerWeek: number; totalLevels: number; pointsPerLevel: 100;
  status: "review" | "published"; audience: string; equipment: string[];
  progression: string[]; activities: ProgramActivity[];
  supportedDietaryPreferences?: string[]; dietaryPreferences: string[]; exclusions: string[]; nutritionPolicy: string;
  sources: string[];
  rewards: Array<{ id: string; level: number; kind: "currency" | "cosmetic";
    asset: string; amount: number; name: string; fulfillment: "ready" | "design" }>;
};
