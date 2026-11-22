"use client";
import {weeklyTimeIssue} from "@/lib/planning/goalWeeklyTime";
import GoalCheckInChoiceRail from "@/components/dashboard/GoalCheckInChoiceRail";
import {goalCheckInOptions} from "@/lib/planning/goalCheckInDates";
import GoalPriorityAllocation from "@/components/dashboard/GoalPriorityAllocation";
import {normalizePriorityDistribution,validPriorityDistribution,priorityGoalRecommendation} from "@/lib/planning/goalPriorityDistribution";
import GoalWeeklyTimeSplit from "@/components/dashboard/GoalWeeklyTimeSplit";

import { CalendarMonthIcon } from "@/components/dashboard/CalendarMonthHeading";
import { calendarMonthColor } from "@/lib/calendar-themes";
import { goalScheduleDefaults } from "@/lib/planning/goalScheduleDefaults";
import { goalDirectionLimits } from "@/lib/planning/goalDirectionLimits";
import Link from "next/link";
import Image from "next/image";
import { createPortal } from "react-dom";
import { BicepsFlexed, Flame, Dumbbell, HeartPulse, Activity, HeartHandshake, TrendingUp, UserRound, ClipboardList, ArrowLeftRight, ChevronLeft, ChevronRight, ChevronDown, X, Apple, Flag, Info, Trophy, Medal, Cake, Ruler, Scale, PersonStanding, CalendarCheck, CalendarDays, CalendarRange, RotateCcw, NotebookPen, Save, Trash2 } from "lucide-react";
import {

  type CSSProperties,
  type ReactNode,
  type KeyboardEvent as ReactKeyboardEvent,
  type WheelEvent as ReactWheelEvent,
  useEffect,
  useCallback,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import DashboardExperience from "@/components/dashboard/DashboardExperience";
import { useProfile } from "@/components/profile/ProfileProvider";
import SessionsCardNavigation from "@/components/dashboard/SessionsCardNavigation";
import styles from "./goals.module.css";
import DashboardTabIcon from "@/components/dashboard/DashboardTabIcon";
import { sessionRewardSummary, sessionRewardLabel } from "@/lib/planning/sessionRewards";
import {activateSavedGoal} from "@/lib/planning/activateSavedGoal";
import GoalBankPager from "@/components/dashboard/GoalBankPager";
import {readGoalDrafts,saveGoalDraft} from "@/lib/planning/goalDraft";
import { readPlanning, planningKeys, planningOwner, planningAccountGeneration, planningRecordVersion, planningSnapshot, subscribePlanning } from "@/lib/planning/store";
import { normalizeGoalId, normalizeGoals, savedGoalsIssue, saveGoalsRecord, type GoalState, type GoalId } from "@/lib/planning/goals";
import { publishedGoalsView, validGoalBank } from "@/lib/planning/goalBank";
import profileStyles from "@/components/profile/ProfileHero.module.css";
import MemberStatsRail from "@/components/profile/MemberStatsRail";
import PhysicalReadinessEditor from "@/components/profile/PhysicalReadinessEditor";
import GoalsHeroInsights from "@/components/dashboard/GoalsHeroInsights";
import {applyStrengthBenchmarkFloors,strengthBenchmarkValues} from "@/lib/planning/strengthBenchmarkGoals";
import {withProfileBenchmarks,applyBenchmarkEdits,type BenchmarkEdits,recentBenchmarks} from "@/lib/planning/recentBenchmarks";
import {readStatsWorkoutLogs} from "@/lib/planning/statsSource";
import {nutritionSuggestionDefaults,nutritionTargetChoice,nutritionSuggestions as calculateNutritionSuggestions} from "@/lib/planning/nutritionSuggestions";
import {nutritionTargetLimits} from "@/lib/planning/nutritionTargetLimits";
import { goalCalorieSuggestion } from "@/lib/planning/goalCalorieSuggestion";
import {derivedGoalWeight} from "@/lib/planning/derivedGoalWeight";
import GoalWeightFigure from "@/components/dashboard/GoalWeightFigure";
import { profileCompositionReference } from "@/lib/compositionReference";
import GoalRealismMeter from "@/components/dashboard/GoalRealismMeter";
import GoalRecap from "@/components/dashboard/GoalRecap";
import { boundedDailyTargets, withDailyTargetDefaults } from "@/lib/planning/dailyTargetRecommendations";
import GoalDailyTargetRail from "@/components/dashboard/GoalDailyTargetRail";
import GoalScheduleDial from "@/components/dashboard/GoalScheduleDial";
import TrainingAreaSelector from "@/components/anatomy/TrainingAreaSelector";
import GoalBankSummaryRow from "@/components/dashboard/GoalBankSummaryRow";
import GoalIdentityIcon from "@/components/dashboard/GoalIdentityIcon";
import GoalPromptEffect,{GoalPromptParticles} from "@/components/dashboard/GoalPromptEffect";
import GoalChoiceInfo from "@/components/dashboard/GoalChoiceInfo";
import GoalNameField from "@/components/dashboard/GoalNameField";
import GoalCheckInDates from "@/components/dashboard/GoalCheckInDates";
import GoalTimelinePicker from "@/components/dashboard/GoalTimelinePicker";

import type { TrainingAreaPreferences } from "@/lib/trainingAreaCare";
import { setsInWeek } from "@/lib/planning/logs";
import { trainingJourneyState, readTrainingJourneyWorkoutLogs } from "@/lib/planning/trainingJourney";
import { cloudHistorySnapshot, serverCloudHistory } from "@/lib/planning/availableLogs";
import { checkInWeek } from "@/lib/planning/checkIns";
import { localDate, validDateOnly } from "@/lib/planning/dates";
import { goalDateMilestones } from "@/lib/planning/goalDateMilestones";
import { goalNumber } from "@/lib/planning/goalNumbers";
import { usePlanningDay } from "@/lib/planning/usePlanningDay";
import { planGoalsNeedReview, inspectWorkoutPlans } from "@/lib/localData/workoutPlanData";
import { ROUTES } from "@/lib/routes";

type JsonObject = Record<string, unknown>;

type ProfileSnapshot = {
  displayName: string;
  primaryGoal: string;
  secondaryGoal: string;
  planDirections: GoalId[];
  goalMode: string;
  goalDeadline: string;
  goalMilestones: string;
  goalPriorityRanking: string;
  currentWeight: string;
  goalWeight: string;
  stepsGoal: string;
  waterGoal: string;
  motivationFocus: string;
  planDirectionNotes: string;
  sessionsPerWeek: string;
  sleepGoal: string;
  trainingAge: string;
};

const storageKeys = [
  "soundFitnessProfile",
  "soundFitnessExerciseStats",
  "soundFitnessWorkoutLogs",
  "soundFitnessFavorites",
  "soundFitnessDraftWorkout",
  "soundFitnessPlan",
  "soundFitnessPhases",
  "soundFitnessGoals",
  "soundFitnessCalendar",
] as const;

const goalOptions: GoalId[] = [
  "Build Muscle",
  "Lose Fat",
  "Maintain",
  "Strength",
  "General Health",
  "Mobility",
  "Conditioning",
  "Recovery",
  "Performance",
];

const goalPriorityOptions = [
  "Strength, recovery, consistency",
  "Muscle, strength, recovery",
  "Fat loss, steps, strength",
  "Performance, conditioning, power",
  "Mobility, pain-free movement, consistency",
  "Balanced",
  "Custom",
] as const;

const goalCards: Array<{
  id: GoalId;
  purpose: string;
  planEffect: string;
  volume: string;
  intensity: string;
  libraryFocus: string;
  phaseType: string;
}> = [
  {
    id: "Build Muscle",
    purpose: "Increase muscle size through useful weekly volume and progression.",
    planEffect: "More accessory work, muscle-group balance, and repeatable hypertrophy slots.",
    volume: "Moderate to high",
    intensity: "Controlled hard sets",
    libraryFocus: "Exercise + Nutrition",
    phaseType: "Hypertrophy block",
  },
  {
    id: "Lose Fat",
    purpose: "Support body composition while preserving strength and consistency.",
    planEffect: "Strength anchors, conditioning, steps, and recovery-aware volume.",
    volume: "Moderate",
    intensity: "Sustainable",
    libraryFocus: "Nutrition + Builder",
    phaseType: "Fat Loss base",
  },
  {
    id: "Maintain",
    purpose: "Keep strength, mobility, and muscle while life stays busy.",
    planEffect: "Efficient full-body sessions with simple progression and recovery guardrails.",
    volume: "Moderate",
    intensity: "Balanced",
    libraryFocus: "Library + Calendar",
    phaseType: "Maintenance cycle",
  },
  {
    id: "Strength",
    purpose: "Drive load progression and technical confidence on key patterns.",
    planEffect: "Compound lifts, longer rest, lower-rep strength slots, and PR tracking.",
    volume: "Moderate",
    intensity: "High but managed",
    libraryFocus: "Exercise Library",
    phaseType: "Strength block",
  },
  {
    id: "General Health",
    purpose: "Build a durable baseline of strength, movement, cardio, and consistency.",
    planEffect: "Balanced total-body training with mobility and low-friction weekly targets.",
    volume: "Base building",
    intensity: "Moderate",
    libraryFocus: "All libraries",
    phaseType: "Foundation",
  },
  {
    id: "Mobility",
    purpose: "Improve range, control, and movement quality without chasing fatigue.",
    planEffect: "More mobility slots, technique work, and tissue-friendly exercise choices.",
    volume: "Frequent small doses",
    intensity: "Low to moderate",
    libraryFocus: "Mobility + Recovery",
    phaseType: "Mobility / Recovery",
  },
  {
    id: "Conditioning",
    purpose: "Build aerobic capacity, intervals, and repeatable output without burying recovery.",
    planEffect: "Cardio blocks, circuits, and conditioning slots shaped around readiness.",
    volume: "Moderate",
    intensity: "Sustainable spikes",
    libraryFocus: "Performance + Builder",
    phaseType: "Conditioning block",
  },
  {
    id: "Recovery",
    purpose: "Lower training heat while rebuilding consistency and confidence.",
    planEffect: "Pain-aware substitutions, lower fatigue, and gradual reloading.",
    volume: "Low to moderate",
    intensity: "Conservative",
    libraryFocus: "Recovery Library",
    phaseType: "Recovery block",
  },
  {
    id: "Performance",
    purpose: "Improve power, athleticism, conditioning, and readiness for sport demands.",
    planEffect: "Carries, jumps, throws, sprints, power intent, and planned recovery.",
    volume: "Moderate",
    intensity: "Quality-first",
    libraryFocus: "Performance Library",
    phaseType: "Performance block",
  },
];

const directionGroups = [
  {title: "Strength & Physique", icon: Dumbbell, color: "#e9b5ff", ids: ["Build Muscle", "Lose Fat", "Strength"]},
  {title: "Fitness & Performance", icon: Activity, color: "#fde68a", ids: ["Conditioning", "Performance"]},
  {title: "Health & Movement", icon: HeartPulse, color: "#99f6e4", ids: ["General Health", "Mobility", "Recovery"]},
];
const directionOptions = directionGroups.flatMap(group => group.ids.map(id => goalCards.find(goal => goal.id === id)!));

const directionShortNames: Record<GoalId,string> = {"Build Muscle":"Muscle","Lose Fat":"Fat loss",Strength:"Strength",Maintain:"Maintain","General Health":"Health",Mobility:"Mobility",Conditioning:"Cond.",Recovery:"Recovery",Performance:"Perf."};
const directionIndicatorIcons = {"Build Muscle": BicepsFlexed, "Lose Fat": Flame, Strength: Dumbbell, Maintain: Scale, "General Health": HeartPulse, Mobility: PersonStanding, Conditioning: Activity, Recovery: HeartHandshake, Performance: TrendingUp};

const planDirectionVisualStyles: Record<
  GoalId,
  {
    accent: string;
    card: string;
    glow: string;
    icon: string;
    ring: string;
    wash: string;
  }
> = {
  "Build Muscle": {
    accent: "border-orange-200/30 bg-orange-300/12 text-orange-50",
    card: "hover:border-orange-200/48 hover:bg-orange-300/10",
    glow: "rgba(251,146,60,0.38)",
    icon: "\u{1F4AA}",
    ring: "border-orange-200/70 bg-orange-300/14 shadow-[0_0_38px_rgba(251,146,60,0.20)]",
    wash: "from-red-500/34 via-orange-300/20 to-transparent",
  },
  "Lose Fat": {
    accent: "border-yellow-200/30 bg-yellow-300/12 text-yellow-50",
    card: "hover:border-yellow-200/48 hover:bg-yellow-300/10",
    glow: "rgba(250,204,21,0.36)",
    icon: "\u{1F525}",
    ring: "border-yellow-200/70 bg-yellow-300/14 shadow-[0_0_38px_rgba(250,204,21,0.18)]",
    wash: "from-yellow-300/34 via-amber-300/20 to-transparent",
  },
  Maintain: {
    accent: "border-slate-200/20 bg-white/[0.06] text-slate-100",
    card: "hover:border-slate-200/34 hover:bg-white/[0.07]",
    glow: "rgba(148,163,184,0.28)",
    icon: "\u2696",
    ring: "border-slate-200/50 bg-slate-300/10 shadow-[0_0_28px_rgba(148,163,184,0.14)]",
    wash: "from-slate-300/18 via-slate-400/10 to-transparent",
  },
  Strength: {
    accent: "border-blue-200/30 bg-blue-300/12 text-blue-50",
    card: "hover:border-blue-200/48 hover:bg-blue-300/10",
    glow: "rgba(96,165,250,0.38)",
    icon: "\u{1F3CB}\uFE0F",
    ring: "border-blue-200/70 bg-blue-300/14 shadow-[0_0_38px_rgba(96,165,250,0.20)]",
    wash: "from-blue-400/34 via-cyan-300/18 to-transparent",
  },
  "General Health": {
    accent: "border-emerald-200/30 bg-emerald-300/12 text-emerald-50",
    card: "hover:border-emerald-200/48 hover:bg-emerald-300/10",
    glow: "rgba(52,211,153,0.34)",
    icon: "\u{1F33F}",
    ring: "border-emerald-200/70 bg-emerald-300/14 shadow-[0_0_38px_rgba(52,211,153,0.18)]",
    wash: "from-emerald-300/32 via-blue-300/16 to-transparent",
  },
  Mobility: {
    accent: "border-teal-200/30 bg-teal-300/12 text-teal-50",
    card: "hover:border-teal-200/48 hover:bg-teal-300/10",
    glow: "rgba(45,212,191,0.36)",
    icon: "\u{1F9D8}",
    ring: "border-teal-200/70 bg-teal-300/14 shadow-[0_0_38px_rgba(45,212,191,0.20)]",
    wash: "from-emerald-300/30 via-teal-300/20 to-transparent",
  },
  Conditioning: {
    accent: "border-sky-200/30 bg-sky-300/12 text-sky-50",
    card: "hover:border-sky-200/48 hover:bg-sky-300/10",
    glow: "rgba(56,189,248,0.36)",
    icon: "\u26A1",
    ring: "border-sky-200/70 bg-sky-300/14 shadow-[0_0_38px_rgba(56,189,248,0.20)]",
    wash: "from-cyan-300/34 via-sky-300/20 to-transparent",
  },
  Recovery: {
    accent: "border-violet-200/30 bg-violet-300/12 text-violet-50",
    card: "hover:border-violet-200/48 hover:bg-violet-300/10",
    glow: "rgba(167,139,250,0.34)",
    icon: "\u272A",
    ring: "border-violet-200/70 bg-violet-300/14 shadow-[0_0_38px_rgba(167,139,250,0.20)]",
    wash: "from-violet-300/32 via-purple-300/18 to-transparent",
  },
  Performance: {
    accent: "border-fuchsia-200/30 bg-fuchsia-300/12 text-fuchsia-50",
    card: "hover:border-fuchsia-200/48 hover:bg-fuchsia-300/10",
    glow: "rgba(217,70,239,0.34)",
    icon: "\u{1F680}",
    ring: "border-fuchsia-200/70 bg-fuchsia-300/14 shadow-[0_0_38px_rgba(217,70,239,0.18)]",
    wash: "from-fuchsia-400/32 via-orange-300/18 to-transparent",
  },
};

const planDirectionInsights: Record<GoalId, string> = {
  "Build Muscle": "Prioritize progressive overload, useful volume, and recovery support.",
  "Lose Fat": "Keep strength anchors while using steps, conditioning, and nutrition consistency.",
  Maintain: "Keep capacity, muscle, and mobility steady with repeatable sessions.",
  Strength: "Prioritize compound skill, heavier loading, longer rest, and repeatable benchmarks.",
  "General Health": "Build a balanced base of strength, mobility, conditioning, and consistency.",
  Mobility: "Add movement quality, joint prep, and range work around the main sessions.",
  Conditioning: "Build aerobic capacity, intervals, and repeatable output without burying recovery.",
  Recovery: "Lower training heat, protect pain-sensitive areas, and progress conservatively.",
  Performance: "Bias power, athletic patterns, conditioning quality, and performance testing.",
};

const planDirectionScrollbarThemes: Record<
  GoalId,
  { from: string; glow: string; to: string; via: string }
> = {
  "Build Muscle": {
    from: "rgba(248,113,113,0.92)",
    glow: "rgba(251,146,60,0.42)",
    to: "rgba(251,146,60,0.86)",
    via: "rgba(251,191,36,0.88)",
  },
  "Lose Fat": {
    from: "rgba(250,204,21,0.94)",
    glow: "rgba(250,204,21,0.40)",
    to: "rgba(251,146,60,0.84)",
    via: "rgba(251,191,36,0.90)",
  },
  Maintain: {
    from: "rgba(148,163,184,0.72)",
    glow: "rgba(148,163,184,0.28)",
    to: "rgba(203,213,225,0.62)",
    via: "rgba(226,232,240,0.72)",
  },
  Strength: {
    from: "rgba(96,165,250,0.92)",
    glow: "rgba(96,165,250,0.42)",
    to: "rgba(34,211,238,0.80)",
    via: "rgba(125,211,252,0.88)",
  },
  "General Health": {
    from: "rgba(45,212,191,0.90)",
    glow: "rgba(45,212,191,0.38)",
    to: "rgba(134,239,172,0.76)",
    via: "rgba(34,211,238,0.84)",
  },
  Mobility: {
    from: "rgba(45,212,191,0.92)",
    glow: "rgba(45,212,191,0.42)",
    to: "rgba(74,222,128,0.78)",
    via: "rgba(94,234,212,0.88)",
  },
  Conditioning: {
    from: "rgba(52,211,153,0.90)",
    glow: "rgba(52,211,153,0.38)",
    to: "rgba(34,211,238,0.84)",
    via: "rgba(125,211,252,0.86)",
  },
  Recovery: {
    from: "rgba(167,139,250,0.92)",
    glow: "rgba(167,139,250,0.40)",
    to: "rgba(217,70,239,0.76)",
    via: "rgba(196,181,253,0.86)",
  },
  Performance: {
    from: "rgba(217,70,239,0.90)",
    glow: "rgba(217,70,239,0.40)",
    to: "rgba(251,146,60,0.78)",
    via: "rgba(244,114,182,0.86)",
  },
};

const safeJsonParse = (value: string | null): unknown => {
  if (!value) return null;
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
};

const asRecord = (value: unknown): JsonObject =>
  value && typeof value === "object" && !Array.isArray(value)
    ? (value as JsonObject)
    : {};

const readLocal = (key: string) =>
  (Object.values(planningKeys) as string[]).includes(key) ? readPlanning(key, null) : key === "soundFitnessPlan" ? inspectWorkoutPlans().plans.find(p => p.status === "active") || null : typeof window === "undefined" ? null : safeJsonParse(window.localStorage.getItem(key));

const getString = (source: JsonObject, keys: string[], fallback = "") => {
  for (const key of keys) {
    const value = source[key];
    if (typeof value === "string" && value.trim()) return value;
    if (typeof value === "number") return String(value);
  }
  return fallback;
};

const getStringArray = (source: JsonObject, key: string) => {
  const value = source[key];
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string" && item.trim().length > 0)
    : [];
};

const normalizePlanDirections = (
  directions: unknown,
  fallbackGoalMode: unknown,
): GoalId[] => {
  if (Array.isArray(directions)) {
    return Array.from(new Set(directions.map(normalizeGoalId).filter((id): id is GoalId => Boolean(id)))).slice(0, 2);
  }

  const fallback = normalizeGoalId(fallbackGoalMode);
  if (fallback) return [fallback];

  return [];
};

const getPlanDirectionComboInsight = (directions: GoalId[]) => {
  if (!directions.length) {
    return "Choose up to 2 plan directions to unlock personalized programming insights.";
  }

  const primary = directions[0].toLowerCase();
  const secondary = directions[1]?.toLowerCase();

  if (!secondary) {
    return `Your plan should bias ${primary} as the main programming filter.`;
  }

  return `Your plan should bias ${primary} while using ${secondary} to shape accessories, warmups, recovery, and conditioning choices.`;
};

const getPlanDirectionScrollbarTheme = (directions: GoalId[]) => {
  const primary = directions[0]
    ? planDirectionScrollbarThemes[directions[0]]
    : planDirectionScrollbarThemes.Strength;
  const secondary = directions[1]
    ? planDirectionScrollbarThemes[directions[1]]
    : planDirectionScrollbarThemes.Performance;

  return {
    from: primary.from,
    glow: directions[1] ? secondary.glow : primary.glow,
    to: secondary.to,
    via: directions[1] ? secondary.via : primary.via,
  };
};

const clampNumber = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const getNumberValue = (value: string, fallback: number, min: number, max: number) => {
  const parsed = Number.parseFloat(value);
  return clampNumber(Number.isFinite(parsed) ? parsed : fallback, min, max);
};

const isCompleteValue = (value: unknown) => {
  if (Array.isArray(value)) return value.length > 0;
  if (typeof value === "number") return Number.isFinite(value) && value > 0;
  if (typeof value === "string") return value.trim().length > 0;
  return Boolean(value);
};

const calculateCompletion = (items: unknown[]) =>
  Math.round(
    (items.filter(isCompleteValue).length / Math.max(items.length, 1)) * 100,
  );

const readArrayLength = (key: string) => {
  const value = readLocal(key);
  return Array.isArray(value) ? value.length : 0;
};

const defaultProfile = (): ProfileSnapshot => ({
  displayName: "Member",
  primaryGoal: "General Health",
  secondaryGoal: "Strength",
  planDirections: [],
  goalMode: "General Health",
  goalDeadline: "",
  goalMilestones: "",
  goalPriorityRanking: "Strength, recovery, consistency",
  currentWeight: "",
  goalWeight: "",
  stepsGoal: "",
  waterGoal: "",
  motivationFocus: "",
  planDirectionNotes: "",
  sessionsPerWeek: "4",
  sleepGoal: "7.5",
  trainingAge: "Not set",
});

const buildGoalsFromProfile = (profile: ProfileSnapshot): GoalState => {
  const planDirections = normalizePlanDirections(profile.planDirections, profile.goalMode);

  return {
    planDirections,
    primaryGoal: normalizeGoalId(profile.primaryGoal) || "General Health",
    secondaryGoal: normalizeGoalId(profile.secondaryGoal) || "",
    constraintGoal: "Recovery-aware training",
    goalStartDate: localDate(),
    goalDeadline: profile.goalDeadline,
    goalMilestones: profile.goalMilestones,
    goalPriorityRanking: profile.goalPriorityRanking || "Strength, recovery, consistency",
    currentWeight: profile.currentWeight,
    goalWeight: profile.goalWeight,
    targetWeeklySessions: profile.sessionsPerWeek || "",
    targetWeeklySets: "48",
    targetProtein: "150",
    targetSteps: profile.stepsGoal || "8000",
    stepsGoal: profile.stepsGoal,
    targetSleep: profile.sleepGoal || "7.5",
    waterGoal: profile.waterGoal,
    benchmarkGoal: "Improve one key lift or movement standard this cycle.",
    goalMode: planDirections[0] || profile.goalMode || "General Health",
    motivationFocus: profile.motivationFocus,
    planDirectionNotes: profile.planDirectionNotes,
  };
};

const getProfileSnapshot = (): ProfileSnapshot => {
  const profile = asRecord(readLocal("soundFitnessProfile"));
  const fallback = defaultProfile();

  return {
    displayName: getString(profile, ["fullName", "displayName", "name"], fallback.displayName),
    primaryGoal: getString(profile, ["primaryGoal", "goal", "goalMode"], fallback.primaryGoal),
    secondaryGoal: getString(profile, ["secondaryGoal"], fallback.secondaryGoal),
    planDirections: normalizePlanDirections(
      getStringArray(profile, "planDirections"),
      getString(profile, ["goalMode", "mode"], ""),
    ),
    goalMode: getString(profile, ["goalMode", "mode"], fallback.goalMode),
    goalDeadline: getString(profile, ["goalDeadline"], fallback.goalDeadline),
    goalMilestones: getString(profile, ["goalMilestones"], fallback.goalMilestones),
    goalPriorityRanking: getString(profile, ["goalPriorityRanking"], fallback.goalPriorityRanking),
    currentWeight: getString(profile, ["currentWeight", "weight"], fallback.currentWeight),
    goalWeight: getString(profile, ["goalWeight"], fallback.goalWeight),
    stepsGoal: getString(profile, ["stepsGoal", "targetSteps"], fallback.stepsGoal),
    waterGoal: getString(profile, ["waterGoal", "hydrationGoal"], fallback.waterGoal),
    motivationFocus: getString(profile, ["motivationFocus", "goalMotivation"], fallback.motivationFocus),
    planDirectionNotes: getString(profile, ["planDirectionNotes"], fallback.planDirectionNotes),
    sessionsPerWeek: getString(profile, ["sessionsPerWeek", "weeklyTarget"], fallback.sessionsPerWeek),
    sleepGoal: getString(profile, ["sleepGoal"], fallback.sleepGoal),
    trainingAge: getString(profile, ["trainingAge", "trainingLevel"], fallback.trainingAge),
  };
};

function Field({
  label,
  onChange,
  value,
  suffix,
}: {
  label: string;
  onChange: (value: string) => void;
  suffix?: string;
  value: string;
}) {
  return (
    <label className="block rounded-[24px] border border-white/10 bg-white/[0.045] p-4">
      <span className="text-[10px] font-black uppercase tracking-[0.18em] text-slate-400">
        {label}
      </span>
      <div className="mt-3 flex items-center gap-2">
        <input
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="min-w-0 flex-1 bg-transparent text-2xl font-black text-white outline-none placeholder:text-slate-600"
          placeholder="0"
        />
        {suffix ? <span className="text-xs font-bold text-slate-500">{suffix}</span> : null}
      </div>
    </label>
  );
}

function MetricSliderField({
  bare = false,
  accent = "rgb(103,232,249)",
  defaultValue,
  helper,
  label,
  max,
  min,
  onChange,
  step = 1,
  suffix,
  value,
}: {
  bare?: boolean;
  accent?: string;
  defaultValue: number;
  helper: string;
  label: string;
  max: number;
  min: number;
  onChange: (value: string) => void;
  step?: number;
  suffix: string;
  value: string;
}) {
  const numeric = getNumberValue(value, defaultValue, min, max);
  const progress = ((numeric - min) / (max - min)) * 100;
  const decimals = step < 1 ? 2 : 0;
  const formatValue = (next: number) =>
    Number(next.toFixed(decimals)).toString();
  const updateValue = (next: number) => {
    const clamped = clampNumber(next, min, max);
    onChange(formatValue(clamped));
  };

  return (
    <div className={bare ? "px-2 py-1" : "rounded-[24px] border border-white/10 bg-white/[0.045] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.18em] text-slate-400">
            {label}
          </p>
          <p className="mt-2 text-3xl font-black text-white">
            {value ? numeric.toLocaleString() : "Not set"}{" "}
            <span className="text-xs font-black uppercase tracking-[0.14em] text-slate-500">
              {suffix}
            </span>
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => updateValue(numeric - step)}
            className="grid h-9 w-9 place-items-center rounded-2xl border border-white/10 bg-slate-950/62 text-sm font-black text-slate-300 transition hover:border-cyan-200/30 hover:text-white"
            aria-label={`Decrease ${label}`}
          >
            &lt;
          </button>
          <button
            type="button"
            onClick={() => updateValue(numeric + step)}
            className="grid h-9 w-9 place-items-center rounded-2xl border border-white/10 bg-slate-950/62 text-sm font-black text-slate-300 transition hover:border-cyan-200/30 hover:text-white"
            aria-label={`Increase ${label}`}
          >
            &gt;
          </button>
        </div>
      </div>
      <input
        type="range"
        aria-label={label}
        min={min}
        max={max}
        step={step}
        value={numeric}
        onChange={(event) => updateValue(Number(event.target.value))}
        className="mt-4 h-2 w-full cursor-pointer appearance-none rounded-full border border-white/10 outline-none [&::-moz-range-thumb]:h-5 [&::-moz-range-thumb]:w-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-slate-950 [&::-moz-range-thumb]:bg-white [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-slate-950 [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:shadow-[0_0_18px_rgba(255,255,255,0.20)]"
        style={{
          background: `linear-gradient(90deg, ${accent} 0%, ${accent} ${progress}%, rgba(15,23,42,0.84) ${progress}%, rgba(15,23,42,0.84) 100%)`,
        }}
      />
      <div className="mt-2 flex justify-between text-[10px] font-black uppercase tracking-[0.12em] text-slate-500">
        <span>{min.toLocaleString()}</span>
        <span>{max.toLocaleString()}</span>
      </div>
      {helper && <p className="mt-3 text-xs font-semibold leading-5 text-slate-400">{helper}</p>}
    </div>
  );
}


function SelectField({
  label,
  onChange,
  options,
  value,
}: {
  label: string;
  onChange: (value: string) => void;
  options: string[];
  value: string;
}) {
  return (
    <label className="block">
      <span className="text-[10px] font-black uppercase tracking-[0.18em] text-cyan-200">
        {label}
      </span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-2 min-h-[48px] w-full rounded-2xl border border-white/10 bg-slate-950/80 px-4 py-3 text-sm font-bold text-white outline-none transition focus:border-cyan-300"
      >
        {options.map((option) => (
          <option key={option}>{option}</option>
        ))}
      </select>
    </label>
  );
}

function TranslationCard({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-slate-950/55 p-4">
      <p className="text-[10px] font-black uppercase tracking-[0.18em] text-slate-500">
        {label}
      </p>
      <p className="mt-2 text-sm font-bold leading-6 text-slate-200">{value}</p>
    </div>
  );
}

type GoalOrbiterIconName =
  | "calendar"
  | "compass"
  | "scale"
  | "signal"
  | "stage"
  | "nutrition";

function GoalOrbiterIcon({
  name,
  className = "h-5 w-5",
}: {
  className?: string;
  name: GoalOrbiterIconName;
}) {
  const iconProps = {
    className,
    fill: "none",
    stroke: "currentColor",
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    strokeWidth: 2.2,
    viewBox: "0 0 24 24",
  };

  switch (name) {
    case "nutrition": return <Apple className={className} aria-hidden="true" />;
    case "calendar":
      return (
        <svg {...iconProps}>
          <path d="M8 2v4" />
          <path d="M16 2v4" />
          <rect height="18" rx="3" width="18" x="3" y="4" />
          <path d="M3 10h18" />
          <path d="M8 14h3" />
          <path d="M13 14h3" />
          <path d="M8 18h3" />
        </svg>
      );
    case "compass":
      return (
        <svg {...iconProps}>
          <circle cx="12" cy="12" r="9" />
          <path d="m15.5 8.5-2 5-5 2 2-5 5-2Z" />
        </svg>
      );
    case "scale":
      return (
        <svg {...iconProps}>
          <path d="M7 20h10" />
          <path d="M12 4v16" />
          <path d="M5 7h14" />
          <path d="m6 7-3 6h6L6 7Z" />
          <path d="m18 7-3 6h6l-3-6Z" />
        </svg>
      );
    case "signal":
      return (
        <svg {...iconProps}>
          <path d="M4 19v-4" />
          <path d="M9 19V9" />
          <path d="M14 19v-7" />
          <path d="M19 19V5" />
        </svg>
      );
    case "stage":
      return (
        <svg {...iconProps}>
          <path d="M5 19h14" />
          <path d="M7 15h10" />
          <path d="M9 11h6" />
          <path d="M12 5v6" />
          <path d="m9 8 3-3 3 3" />
        </svg>
      );
    default:
      return (
        <svg {...iconProps}>
          <circle cx="12" cy="12" r="8" />
        </svg>
      );
  }
}

export default function GoalsPage() {
  const { profile: memberIdentity, updateProfile: updateMemberProfile } = useProfile();
  usePlanningDay();
  useSyncExternalStore(subscribePlanning, planningSnapshot, planningSnapshot);
  useSyncExternalStore(subscribePlanning, cloudHistorySnapshot, serverCloudHistory);
  const weekStart = checkInWeek(new Date());
  const weekEnd = new Date(`${weekStart}T12:00:00`); weekEnd.setDate(weekEnd.getDate() + 6);
  const weeklySets = setsInWeek(weekStart, localDate(weekEnd));
  const favoriteCount = readArrayLength("soundFitnessFavorites");
  const [profile, setProfile] = useState<ProfileSnapshot>(() => defaultProfile());
  const [goals, setGoals] = useState<GoalState>(() => buildGoalsFromProfile(defaultProfile()));
  const [activeGoalsHeaderIndex, setActiveGoalsHeaderIndex] = useState(0);
  const [goalsHeaderSlideDirection, setGoalsHeaderSlideDirection] =
    useState<"left" | "right">("right");
  const [activeGoalsOrbiterRow, setActiveGoalsOrbiterRow] = useState(0);
  const goalsViewportRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const viewport = goalsViewportRef.current;
    if (!viewport) return;
    let previousHeight = viewport.clientHeight;
    const observer = new ResizeObserver(() => {
      const height = viewport.clientHeight;
      if (!height || height === previousHeight) return;
      const row = Math.round(viewport.scrollTop / Math.max(1, previousHeight));
      previousHeight = height;
      viewport.scrollTo({ top: row * height, behavior: "instant" });
      setActiveGoalsOrbiterRow(row);
    });
    observer.observe(viewport);
    return () => observer.disconnect();
  }, []);
  const [activeGoalOrbiterIndex, setActiveGoalOrbiterIndex] = useState(0);
  const [furthestGoalQuestion,setFurthestGoalQuestion]=useState(0);
  useEffect(()=>{setFurthestGoalQuestion(current=>Math.max(current,activeGoalOrbiterIndex));},[activeGoalOrbiterIndex]);
  const [highlightedDirection, setHighlightedDirection] = useState(0);
  const [checkInHelpOpen, setCheckInHelpOpen] = useState(false);
  const [strengthHelpOpen, setStrengthHelpOpen] = useState(false);
  const [nutritionHelpOpen,setNutritionHelpOpen]=useState(false);
  const [goalRecapOpen,setGoalRecapOpen]=useState(false);
  const [heroGoalRecapOpen,setHeroGoalRecapOpen]=useState(false);
  const [confirmedGoalSteps,setConfirmedGoalSteps]=useState<Record<number,string>>({});
  const [goalIdeasOpen, setGoalIdeasOpen] = useState(false);
  const [directionLimitOpen, setDirectionLimitOpen] = useState(false);
  const [planDirectionMessage, setPlanDirectionMessage] = useState("");
  const [planDirectionScrolling, setPlanDirectionScrolling] = useState(false);
  const [masterJourneyExpanded, setMasterJourneyExpanded] = useState(false);
  const [openMasterJourney, setOpenMasterJourney] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState("");
  const [expandedBankGoal, setExpandedBankGoal] = useState<string | null>(null);
  const [openGoalBankGroup,setOpenGoalBankGroup]=useState<"working"|"completed"|"drafts">("working");
  const [goalCelebration, setGoalCelebration] = useState("");
  const draftBaseline=useRef("");
  const enteredGoalInfo=useRef(false);
  const [hasEnteredGoalInfo,setHasEnteredGoalInfo]=useState(false);
  const markGoalInput=()=>{enteredGoalInfo.current=true;setHasEnteredGoalInfo(true);};
  const restoreGoalInput=(value:GoalState)=>{const entered=Boolean(value.goalTitle?.trim() || value.goalDeadline || value.goalIcon && value.goalIcon!=="flag");enteredGoalInfo.current=entered;setHasEnteredGoalInfo(entered);};
  const draftReady=useRef(false);
  const allowGoalLeave=useRef(false);
  const [pendingGoalLeave,setPendingGoalLeave]=useState<{row?:number;url?:string;reset?:boolean}|null>(null);
  const [savedSnapshot, setSavedSnapshot] = useState("");
  const publishedGoals = useMemo(() => publishedGoalsView(savedSnapshot ? JSON.parse(savedSnapshot) as GoalState : {}), [savedSnapshot]);
  const goalsVersionRef = useRef(planningRecordVersion(planningKeys.goals));
  const accountRef = useRef(planningOwner());
  const generationRef = useRef(planningAccountGeneration());
  const goalsRef = useRef(goals);
  const savedRef = useRef(savedSnapshot);
  const freshGoalDraftKey = () => `soundFitnessGoalEditorDraft:v2:${planningOwner() || "preview"}`;
  useEffect(() => { savedRef.current = savedSnapshot; }, [savedSnapshot]);
  useEffect(() => subscribePlanning(() => {
    if (!window.sessionStorage.getItem(freshGoalDraftKey()) && savedRef.current && JSON.stringify(goalsRef.current) === savedRef.current) {
      const record = withDailyTargetDefaults({ ...buildGoalsFromProfile(getProfileSnapshot()), ...normalizeGoals(readPlanning(planningKeys.goals, {})) }, asRecord(readLocal("soundFitnessProfile"))) as GoalState;
      goalsVersionRef.current = planningRecordVersion(planningKeys.goals);
      accountRef.current = planningOwner(); generationRef.current = planningAccountGeneration();
      setGoals(record); setSavedSnapshot(JSON.stringify(record));
    }
  }), []);
  useEffect(()=>{
    const dirty=()=>Boolean(draftBaseline.current && enteredGoalInfo.current && JSON.stringify(goalsRef.current)!==draftBaseline.current);
    const unload=(event:BeforeUnloadEvent)=>{if(dirty()){event.preventDefault();event.returnValue="";}};
    const navigate=(event:MouseEvent)=>{const target=event.target as Element|null;const link=target?.closest("a[href]") as HTMLAnchorElement|null;if(!link || link.target==="_blank" || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || !dirty() || allowGoalLeave.current)return;if(link.href===window.location.href || link.getAttribute("href")?.startsWith("#"))return;event.preventDefault();event.stopPropagation();setPendingGoalLeave({url:link.href});};
    window.addEventListener("beforeunload",unload);document.addEventListener("click",navigate,true);
    return()=>{window.removeEventListener("beforeunload",unload);document.removeEventListener("click",navigate,true);};
  },[]);
  const planDirectionSliderRef = useRef<HTMLDivElement | null>(null);
  const planDirectionScrollTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem("soundFitnessDashboardGoalsVisited", "true");
    }

    const profileSnapshot = getProfileSnapshot();
    const storedGoals = normalizeGoals(asRecord(readLocal("soundFitnessGoals")));
    const mergedGoals = {
      ...buildGoalsFromProfile(profileSnapshot),
      ...storedGoals,
    } as GoalState;
    const nextGoals = {
      ...mergedGoals,
      planDirections: normalizePlanDirections(
        mergedGoals.planDirections,
        mergedGoals.goalMode,
      ),
      primaryGoal: normalizeGoalId(mergedGoals.primaryGoal) || "General Health",
      secondaryGoal: normalizeGoalId(mergedGoals.secondaryGoal) || "",
      stepsGoal: getString(storedGoals, ["stepsGoal", "targetSteps"], mergedGoals.stepsGoal || mergedGoals.targetSteps || ""),
      targetSteps: getString(storedGoals, ["targetSteps", "stepsGoal"], mergedGoals.targetSteps || mergedGoals.stepsGoal || "8000"),
      waterGoal: getString(storedGoals, ["waterGoal"], mergedGoals.waterGoal || ""),
    } as GoalState;

    goalsVersionRef.current = planningRecordVersion(planningKeys.goals);
      accountRef.current = planningOwner(); generationRef.current = planningAccountGeneration();
    setProfile(profileSnapshot);
    const initializedGoals = withDailyTargetDefaults(nextGoals, asRecord(readLocal("soundFitnessProfile"))) as GoalState;
    let freshDraft: GoalState | null = null;
    try { const raw=window.sessionStorage.getItem(freshGoalDraftKey()); if(raw) freshDraft=JSON.parse(raw) as GoalState; } catch { /* Ignore an unreadable tab-local draft. */ }
    if(freshDraft?.activeGoalId && initializedGoals.goalBank?.some(entry=>entry.id===freshDraft!.activeGoalId && entry.completedAt)) {
      freshDraft=null;window.sessionStorage.removeItem(freshGoalDraftKey());
    }
    const restored=freshDraft ? {...freshDraft,goalBank:initializedGoals.goalBank} : initializedGoals;
    if(freshDraft){restoreGoalInput(restored);goalsRef.current=restored;draftBaseline.current=JSON.stringify(restored);setGoals(restored);}
    else startNewGoal(initializedGoals);
    setSavedSnapshot(JSON.stringify(initializedGoals));
  }, []);

  useEffect(() => {
    return () => {
      if (planDirectionScrollTimerRef.current) {
        window.clearTimeout(planDirectionScrollTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if(!draftReady.current){draftReady.current=true;return;}
    if (!savedSnapshot) return;
    goalsRef.current=goals;
    if (window.sessionStorage.getItem(freshGoalDraftKey())) window.sessionStorage.setItem(freshGoalDraftKey(),JSON.stringify(goals));
  }, [goals]);

  const selectedDirections = useMemo(
    () => normalizePlanDirections(goals.planDirections, goals.goalMode),
    [goals.goalMode, goals.planDirections],
  );
  const primaryDirection = selectedDirections[0];
  const secondaryDirection = selectedDirections[1];
  const activeDirection = primaryDirection || goals.primaryGoal;
  const scrollbarTheme = getPlanDirectionScrollbarTheme(selectedDirections);
  const planDirectionScrollbarStyle = {
    "--plan-scroll-from": scrollbarTheme.from,
    "--plan-scroll-glow": scrollbarTheme.glow,
    "--plan-scroll-to": scrollbarTheme.to,
    "--plan-scroll-via": scrollbarTheme.via,
  } as CSSProperties;
  const weeklyTarget = Number(goals.targetWeeklySets) || 48;
  const completion = Math.min(Math.round((weeklySets / weeklyTarget) * 100), 140);
  const savedGoalIssue = savedGoalsIssue(readPlanning(planningKeys.goals, {}));
  const unsavedGoalChanges = Boolean(savedSnapshot && JSON.stringify(goals) !== savedSnapshot);
  const weightDelta =
    Number(goals.goalWeight || 0) && Number(goals.currentWeight || 0)
      ? Number(goals.goalWeight) - Number(goals.currentWeight)
      : 0;
  const milestoneCount = goals.goalMilestones
    .split(/\n|,/)
    .map((item) => item.trim())
    .filter(Boolean).length;
  const deadlineDate = goals.goalDeadline
    ? new Date(`${goals.goalDeadline}T00:00:00`)
    : null;
  const goalDeadlineLabel =
    deadlineDate && !Number.isNaN(deadlineDate.getTime())
      ? new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      }).format(deadlineDate)
      : goals.goalDeadline || "Timeline open";
  const goalPrioritySelectOptions =
    goals.goalPriorityRanking &&
    !goalPriorityOptions.includes(
      goals.goalPriorityRanking as (typeof goalPriorityOptions)[number],
    )
      ? [goals.goalPriorityRanking, ...goalPriorityOptions]
      : [...goalPriorityOptions];
  const displayName = profile.displayName.trim() || "Member";
  const memberName = getString(memberIdentity, ["fullName", "displayName", "name"], displayName);
  const memberPhoto = getString(memberIdentity, ["profileImage", "avatarUrl"], "");
  const memberHandle = getString(memberIdentity, ["username", "handle"], memberName.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 24)).replace(/^@+/, "");
  const memberBirthday = getString(memberIdentity, ["birthday"], "");
  const birthDate = memberBirthday ? new Date(`${memberBirthday}T00:00:00`) : null;
  const today = new Date();
  const birthdayPending = birthDate && (today.getMonth() < birthDate.getMonth() || (today.getMonth() === birthDate.getMonth() && today.getDate() < birthDate.getDate()));
  const memberAge = birthDate && Number.isFinite(birthDate.getTime()) ? today.getFullYear() - birthDate.getFullYear() - (birthdayPending ? 1 : 0) : null;
  const memberGender = getString(memberIdentity, ["gender"], "");
  const rawMemberHeight = getString(memberIdentity, ["height"], "");
  const metricHeight = asRecord(memberIdentity.appPersonalization).preferredUnitSystem === "kg";
  const numericHeight = /^\d+(\.\d+)?$/.test(rawMemberHeight) ? Number(rawMemberHeight) : null;
  const memberHeight = numericHeight !== null ? metricHeight ? `${numericHeight} cm` : `${Math.floor(Math.round(numericHeight) / 12)}′ ${Math.round(numericHeight) % 12}″` : rawMemberHeight;
  const firstName = displayName.split(/\s+/)[0] || "Member";
  const goalRewards = sessionRewardSummary(readPlanning(planningKeys.profile, {}), []);
  const soundPoints = goalRewards.soundPoints;
  const soundTokens = goalRewards.soundTokens;
  const goalsHeaderLinks = [
    {
      href: ROUTES.dashboard.home,
      icon: "dashboard",
      label: "Dashboard",
      meta: "Command",
      tone:
        "border-cyan-200/30 bg-cyan-300/10 text-cyan-100 hover:border-cyan-100/45 hover:bg-cyan-300/16",
    },
    {
      href: ROUTES.dashboard.profile,
      icon: "profile",
      label: "Profile",
      meta: "Identity",
      tone:
        "border-cyan-200/30 bg-cyan-300/10 text-cyan-100 hover:border-cyan-100/45 hover:bg-cyan-300/16",
    },
    {
      href: ROUTES.dashboard.sessions,
      icon: "workout",
      label: "Workout",
      meta: "Sessions",
      tone:
        "border-sky-200/28 bg-sky-300/10 text-sky-100 hover:border-sky-100/45 hover:bg-sky-300/16",
    },
    {
      href: ROUTES.nutritionPortal.home,
      icon: "nutrition",
      label: "Nutrition",
      meta: "Fuel",
      tone:
        "border-emerald-200/28 bg-emerald-300/10 text-emerald-100 hover:border-emerald-100/45 hover:bg-emerald-300/16",
    },
    {
      href: ROUTES.dashboard.recovery,
      icon: "recovery",
      label: "Recovery",
      meta: "Readiness",
      tone:
        "border-violet-200/28 bg-violet-300/10 text-violet-100 hover:border-violet-100/45 hover:bg-violet-300/16",
    },
    {
      href: ROUTES.performance.home,
      icon: "performance",
      label: "Performance",
      meta: "Athletic",
      tone:
        "border-amber-200/30 bg-amber-300/10 text-amber-100 hover:border-amber-100/45 hover:bg-amber-300/16",
    },
    {
      href: ROUTES.learning.home,
      icon: "education",
      label: "Education",
      meta: "Learning",
      tone:
        "border-blue-200/28 bg-blue-300/10 text-blue-100 hover:border-blue-100/45 hover:bg-blue-300/16",
    },
    {
      href: ROUTES.soundworld.home,
      icon: "soundworld",
      label: "Sound World",
      meta: "Community",
      tone:
        "border-pink-200/28 bg-pink-300/10 text-pink-100 hover:border-pink-100/45 hover:bg-pink-300/16",
    },
  ] as const;
  const activeGoalsHeaderLink =
    goalsHeaderLinks[activeGoalsHeaderIndex % goalsHeaderLinks.length] ||
    goalsHeaderLinks[0];
  const goalsHeaderCommandLink =
    goalsHeaderLinks.find((dashboardLink) => dashboardLink.label === "Dashboard") ||
    goalsHeaderLinks[0];
  const rotateGoalsHeaderRail = (direction: "left" | "right") => {
    setGoalsHeaderSlideDirection(direction);
    setActiveGoalsHeaderIndex((currentIndex) =>
      direction === "left"
        ? (currentIndex - 1 + goalsHeaderLinks.length) %
          goalsHeaderLinks.length
        : (currentIndex + 1) % goalsHeaderLinks.length,
    );
  };
  const goalsOrbiterRows = ["Goals Overview","Your Goals","Goal Bank","Proceed to training plans"].map(label=>({label}));
  const activeGoalsOrbiterRowIndex = Math.max(
    0,
    Math.min(activeGoalsOrbiterRow, goalsOrbiterRows.length - 1),
  );
  const setGoalsOrbiterRow=(rowIndex:number)=>{const next=Math.max(0,Math.min(rowIndex,goalsOrbiterRows.length-1));if(!allowGoalLeave.current && activeGoalsOrbiterRowIndex===1 && next!==1 && draftBaseline.current && enteredGoalInfo.current && JSON.stringify(goalsRef.current)!==draftBaseline.current){setPendingGoalLeave({row:next});return;}setActiveGoalsOrbiterRow(next);const el=goalsViewportRef.current;if(el)el.scrollTo({top:next*el.clientHeight,behavior:Math.abs(next-activeGoalsOrbiterRowIndex)>1||window.matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});};
  const moveGoalsOrbiterRow=(direction:-1|1)=>setGoalsOrbiterRow(activeGoalsOrbiterRowIndex+direction);
  const handleGoalsOrbiterWheel = (event: ReactWheelEvent<HTMLElement>) => {
    if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    if (Math.abs(event.deltaY) < 18) return;

    const direction = event.deltaY > 0 ? 1 : -1;
    const nextIndex = Math.max(
      0,
      Math.min(activeGoalsOrbiterRowIndex + direction, goalsOrbiterRows.length - 1),
    );

    if (nextIndex === activeGoalsOrbiterRowIndex) return;
    event.preventDefault();
    setGoalsOrbiterRow(nextIndex);
  };
  const handleGoalsOrbiterKeyDown = (event: ReactKeyboardEvent<HTMLElement>) => {
    const target = event.target as HTMLElement | null;
    if (
      target?.isContentEditable ||
      ["A", "BUTTON", "INPUT", "SELECT", "TEXTAREA"].includes(
        target?.tagName || "",
      )
    ) {
      return;
    }

    if (event.key === "ArrowDown" || event.key === "PageDown") {
      event.preventDefault();
      moveGoalsOrbiterRow(1);
    } else if (event.key === "ArrowUp" || event.key === "PageUp") {
      event.preventDefault();
      moveGoalsOrbiterRow(-1);
    }
  };

  const renderGoalsOrbiterTopMenu = () => (
    <div className="sticky top-0 z-[120] mb-0 w-full overflow-hidden border-b border-cyan-100/18 bg-[radial-gradient(circle_at_16%_0%,rgba(34,211,238,0.18),transparent_34%),radial-gradient(circle_at_88%_12%,rgba(251,191,36,0.10),transparent_30%),linear-gradient(135deg,rgba(15,23,42,0.86),rgba(2,6,23,0.78))] shadow-[0_20px_70px_rgba(0,0,0,0.34),0_0_34px_rgba(34,211,238,0.10),inset_0_1px_0_rgba(255,255,255,0.10)] backdrop-blur-xl">
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-6 top-0 h-px rounded-full bg-gradient-to-r from-transparent via-cyan-100/55 to-transparent"
      />
      <div className="relative mx-auto flex min-h-[84px] w-full max-w-[1840px] items-center gap-4 px-3 py-3 sm:px-4 sm:py-4 md:px-6 xl:px-8 2xl:px-10">
        <Link
          aria-label="Open Sound Fitness dashboard"
          className="flex min-h-[58px] min-w-0 shrink-0 items-center gap-3 rounded-[24px] border border-transparent bg-transparent px-2.5 py-2 transition hover:border-cyan-100/24 hover:bg-cyan-300/8"
          href={ROUTES.dashboard.home}
        >
          <Image
            alt="Sound Fitness"
            className="h-10 w-10 shrink-0 rounded-full object-contain"
            height={40}
            src="/sound-fitness-logo.png"
            width={40}
          />
          <span className="hidden min-w-0 leading-[0.9] sm:block">
            <span className="block text-sm font-black uppercase tracking-[0.12em] text-white">
              Sound
            </span>
            <span className="block text-[9px] font-black uppercase tracking-[0.34em] text-cyan-300">
              Fitness
            </span>
          </span>
          <span className="hidden rounded-full border border-cyan-200/28 bg-cyan-300/10 px-2.5 py-1 text-[9px] font-black uppercase tracking-[0.13em] text-cyan-100 lg:inline-flex">
            Member
          </span>
        </Link>

        <div className="min-w-0 flex-1" />

        <div
          aria-label="Dashboard selector"
          className="flex w-fit max-w-[calc(100vw-7.5rem)] shrink-0 select-none items-center gap-1.5 bg-transparent p-0 shadow-none md:max-w-[min(56vw,520px)] lg:max-w-none"
        >
          <button
            aria-label="Previous dashboard"
            className="grid h-11 w-9 shrink-0 place-items-center rounded-2xl border border-transparent bg-transparent text-xs font-black text-cyan-100/80 transition hover:-translate-x-0.5 hover:border-amber-200/28 hover:bg-amber-300/8 hover:text-amber-100 active:scale-95"
            onClick={() => rotateGoalsHeaderRail("left")}
            type="button"
          >
            &lt;
          </button>
          <Link
            className={`flex min-h-[58px] w-auto min-w-max shrink-0 items-center gap-3 rounded-[22px] border border-transparent bg-transparent px-2.5 py-2 text-left text-cyan-50 shadow-none transition hover:-translate-y-0.5 hover:bg-white/[0.04] ${
              goalsHeaderSlideDirection === "right"
                ? "animate-[sessions-dashboard-chip-slide-from-right_220ms_ease-out]"
                : "animate-[sessions-dashboard-chip-slide-from-left_220ms_ease-out]"
            }`}
            draggable={false}
            href={activeGoalsHeaderLink.href}
            key={`${activeGoalsHeaderLink.label}-${goalsHeaderSlideDirection}`}
            onDragStart={(event) => event.preventDefault()}
          >
            <span
              aria-hidden="true"
              className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl border text-[11px] font-black shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_0_16px_rgba(255,255,255,0.06)] ${activeGoalsHeaderLink.tone}`}
            >
              <DashboardTabIcon name={activeGoalsHeaderLink.icon} />
            </span>
            <span className="shrink-0 whitespace-nowrap">
              <span className="block text-[8px] font-black uppercase tracking-[0.14em] opacity-70">
                {activeGoalsHeaderLink.meta}
              </span>
              <span className="mt-0.5 block text-[10px] font-black uppercase tracking-[0.12em] sm:text-[11px]">
                {activeGoalsHeaderLink.label}
              </span>
            </span>
            <span
              className={`shrink-0 rounded-2xl border px-3 py-2 text-right ${activeGoalsHeaderLink.tone}`}
            >
              <span className="block text-[8px] font-black uppercase tracking-[0.1em] opacity-75">
                recorded pts
              </span>
              <span className="block text-sm font-black leading-none [text-shadow:0_1px_12px_rgba(0,0,0,0.34)]">
                {sessionRewardLabel(soundPoints)}
              </span>
            </span>
          </Link>
          {activeGoalsHeaderLink.label !== "Dashboard" ? (
            <Link
              aria-label="Open command dashboard"
              className={`group flex min-h-[58px] w-auto min-w-max shrink-0 items-center gap-2 rounded-[22px] border px-2.5 py-2 text-left shadow-[0_0_20px_rgba(251,191,36,0.08)] transition hover:-translate-y-0.5 ${goalsHeaderCommandLink.tone}`}
              draggable={false}
              href={goalsHeaderCommandLink.href}
              onDragStart={(event) => event.preventDefault()}
            >
              <span
                aria-hidden="true"
                className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl border text-[11px] font-black shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_0_16px_rgba(251,191,36,0.10)] ${goalsHeaderCommandLink.tone}`}
              >
                <DashboardTabIcon name={goalsHeaderCommandLink.icon} />
              </span>
              <span className="hidden shrink-0 whitespace-nowrap sm:block">
                <span className="block text-[8px] font-black uppercase tracking-[0.14em] opacity-70">
                  {goalsHeaderCommandLink.meta}
                </span>
                <span className="mt-0.5 block text-[10px] font-black uppercase tracking-[0.12em] sm:text-[11px]">
                  {goalsHeaderCommandLink.label}
                </span>
              </span>
            </Link>
          ) : null}
          <button
            aria-label="Next dashboard"
            className="grid h-11 w-9 shrink-0 place-items-center rounded-2xl border border-transparent bg-transparent text-xs font-black text-cyan-100/80 transition hover:translate-x-0.5 hover:border-amber-200/28 hover:bg-amber-300/8 hover:text-amber-100 active:scale-95"
            onClick={() => rotateGoalsHeaderRail("right")}
            type="button"
          >
            &gt;
          </button>
        </div>

        <Link
          aria-label="Open profile hub"
          className="hidden min-h-[58px] shrink-0 items-center gap-3 rounded-[22px] border border-transparent bg-transparent px-2 py-2 text-left text-slate-200 shadow-none transition hover:-translate-y-0.5 hover:bg-white/[0.04] md:flex"
          href={ROUTES.dashboard.profile}
        >
          <Image
            alt={`${firstName} profile`}
            className="h-10 w-10 rounded-full border border-cyan-200/28 bg-slate-950 object-contain p-0.5 shadow-[0_0_18px_rgba(34,211,238,0.14)]"
            height={40}
            src="/sound-fitness-logo.png"
            width={40}
          />
          <span className="hidden min-w-0 leading-none lg:block">
            <span className="block max-w-[110px] truncate text-[10px] font-black uppercase tracking-[0.12em] text-white">
              {firstName}
            </span>
            <span className="mt-1 block text-[8px] font-black uppercase tracking-[0.14em] text-cyan-200/70">
              Profile Hub
            </span>
          </span>
          <span className="flex items-center gap-3">
            <span className="flex items-center gap-1.5">
              <span className="sr-only">Recorded points</span>
              <svg
                aria-hidden="true"
                className="h-5 w-5 text-amber-200 drop-shadow-[0_0_12px_rgba(250,204,21,0.28)]"
                fill="currentColor"
                viewBox="0 0 24 24"
              >
                <path d="M13.5 2 4.8 13.2h6.1L9.7 22 19.2 9.6h-6.4L13.5 2Z" />
              </svg>
              <span className="text-sm font-black leading-none text-white">
                {sessionRewardLabel(soundPoints)}
              </span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="sr-only">Tokens</span>
              <Image
                alt=""
                aria-hidden="true"
                className="h-5 w-5 rounded-full border border-cyan-200/24 bg-slate-950 object-contain p-0.5 shadow-[0_0_12px_rgba(34,211,238,0.20)]"
                height={20}
                src="/sound-fitness-logo.png"
                width={20}
              />
              <span className="text-sm font-black leading-none text-white">
                {sessionRewardLabel(soundTokens)}
              </span>
            </span>
          </span>
        </Link>
      </div>
    </div>
  );

  const renderGoalsHeroRow = () => (
    <section aria-label="Goals hero row" data-goals-orbiter-row="0" className={styles.hero}>
      <nav className={styles.heroPageNavigation} aria-label="Profile setup pages">
        <Link href={ROUTES.dashboard.profile} className={styles.heroProfileLink}><ChevronLeft aria-hidden="true" /><UserRound aria-hidden="true" /><span className={styles.navigationLabel}><UserRound aria-hidden="true" className={styles.navigationBackdropIcon} /><span>Back to profile</span></span></Link>
        <Link href={ROUTES.dashboard.trainingPlans} className={styles.heroPlansLink}><span className={styles.navigationLabel}><ClipboardList aria-hidden="true" className={styles.navigationBackdropIcon} /><span>Training plans</span></span><ClipboardList aria-hidden="true" /><ChevronRight aria-hidden="true" /></Link>
      </nav>
      <header className={styles.heroIdentityHeader}>
      <Link href={ROUTES.dashboard.profile} className={styles.heroIdentity} aria-label={`Open ${memberName}'s profile`}>
          <span className={styles.heroPhoto}><span aria-hidden="true">{memberName.charAt(0).toUpperCase()}</span>{memberPhoto && <img src={memberPhoto} alt="" onError={event => { event.currentTarget.style.visibility = "hidden"; }} />}</span>
          <span className={styles.heroIdentityText}><span className={styles.heroMemberName}>{memberName}</span>{memberHandle && <span className={styles.heroMemberHandle}>@{memberHandle}</span>}</span>
      </Link>
        <div className={styles.heroPhysicalReadiness}><PhysicalReadinessEditor /></div>
      </header>
      <MemberStatsRail stacked
        accent="#fcd34d"
        heightCm={numericHeight === null ? null : numericHeight * (metricHeight ? 1 : 2.54)}
        weightKg={goalNumber(getString(memberIdentity, ["currentWeight", "weight"], "")) === null ? null : Number(getString(memberIdentity, ["currentWeight", "weight"], "")) / (metricHeight ? 1 : 2.2046226218)}
      >
        <span><Cake aria-hidden="true" />{memberAge !== null && memberAge >= 0 && memberAge <= 120 ? `${memberAge} yrs` : "Age not set"}</span>
        <span><PersonStanding aria-hidden="true" />{memberGender || "Gender not set"}</span>
        <span><Ruler aria-hidden="true" />{memberHeight || "Height not set"}</span>
        <span><Scale aria-hidden="true" />{getString(memberIdentity, ["currentWeight", "weight"], "") ? `${getString(memberIdentity, ["currentWeight", "weight"], "")} ${metricHeight ? "kg" : "lb"}` : "Weight not set"}</span>
      </MemberStatsRail>

      <GoalsHeroInsights onReview={()=>setHeroGoalRecapOpen(true)} onGoalBank={()=>setGoalsOrbiterRow(2)} goals={publishedGoals} onQuestion={index => {startNewGoal();setActiveGoalOrbiterIndex(index); setGoalsOrbiterRow(1);}} />

    </section>
  );

  const editingSavedGoal=Boolean(goals.goalSavedAt && goals.goalBank?.some(entry=>entry.id===goals.activeGoalId && entry.snapshot && !entry.completedAt));
  const requireSequentialGoalEditing = !editingSavedGoal;
  const hasPositiveTarget = (value: unknown) => (goalNumber(value) ?? 0) > 0;
  const confirmationValues: Record<number,string> = {
    3:JSON.stringify([goals.targetWeeklySessions,goals.sessionMinutes,goals.targetWeeklySets]),
    4:JSON.stringify([goals.targetWeeklySessions,goals.sessionMinutes,goals.weeklyTimePlan,selectedDirections]),
    5:JSON.stringify([goals.goalCheckInFrequency,goals.goalStartDate,goals.goalDeadline]),
    6:"skip",
    7:JSON.stringify([goals.targetCalories,goals.targetProtein,goals.targetCarbs,goals.targetFat,goals.targetFiber,goals.waterGoal]),
    8:JSON.stringify([goals.currentWeight,goals.goalWeight,goals.muscleGain,goals.fatLoss,goals.goalDeadline]),
  };
  const hasStrengthTarget=[goals.benchTarget,goals.squatTarget,goals.deadliftTarget,...(goals.additionalTargets || []).map(target=>target.value)].some(hasPositiveTarget);
  const stepConfirmed=(index:number)=>editingSavedGoal || confirmedGoalSteps[index] === confirmationValues[index];
  const sessionScheduleReady = Number(goals.targetWeeklySessions)>=1 && Number(goals.targetWeeklySessions)<=7 && Number(goals.sessionMinutes)>=5 && Number(goals.sessionMinutes)<=150 && Number(goals.targetWeeklySessions)*Number(goals.sessionMinutes)>=15;
  const timeAllocationReady = !weeklyTimeIssue(goals.weeklyTimePlan,selectedDirections) && Number(goals.weeklyTimePlan?.totalMinutes) === Number(goals.targetWeeklySessions)*Number(goals.sessionMinutes);
  const questionRequirements = [
    { complete: Boolean(goals.goalTitle?.trim() && validDateOnly(goals.goalDeadline) && goals.goalDeadline >= localDate(today)), prompt: "Name your goal and choose a target date." },
    { complete: selectedDirections.length > 0, prompt: "Select a first choice for your goal direction." },
    { complete: Boolean(goals.wholeBodyPriority || goals.priorityAreas?.length) && (!goals.priorityDistribution || validPriorityDistribution(goals.priorityDistribution,goals.priorityAreas||[])), prompt: "Choose priority areas or whole-body training." },
    { complete: stepConfirmed(3) && sessionScheduleReady, prompt: "Choose your weekly sessions and time per session." },
    { complete: stepConfirmed(4) && timeAllocationReady, prompt: "Divide your available weekly time between your goals." },
    { complete: stepConfirmed(5) && goalCheckInOptions(goals.goalStartDate||localDate(today),goals.goalDeadline).some(option=>option.value===goals.goalCheckInFrequency), prompt: "Choose your check-in frequency." },
    { complete: hasStrengthTarget || stepConfirmed(6), prompt: "Set a strength target or skip this optional question." },
    { complete: stepConfirmed(7) && [goals.targetCalories,goals.targetProtein,goals.targetCarbs,goals.targetFat,goals.targetFiber,goals.waterGoal].some(hasPositiveTarget), prompt: "Set at least one nutrition or water target." },
    { complete: stepConfirmed(8) && hasPositiveTarget(goals.goalWeight), prompt: "Set your goal weight." },
    { complete: true, prompt: "Review your goal recap and difficulty." },
  ];
  const canOpenGoalQuestion = (index:number) => index >= 0 && index < questionRequirements.length && (editingSavedGoal || questionRequirements.slice(0,index).every(requirement=>requirement.complete));
  const navigateGoalQuestion = (index:number) => { if(canOpenGoalQuestion(index)) setActiveGoalOrbiterIndex(index); };
  const canConfirmCurrentQuestion = canOpenGoalQuestion(activeGoalOrbiterIndex) && (
    (activeGoalOrbiterIndex===3 && sessionScheduleReady) || (activeGoalOrbiterIndex===4 && timeAllocationReady) ||
    (activeGoalOrbiterIndex===7 && [goals.targetCalories,goals.targetProtein,goals.targetCarbs,goals.targetFat,goals.targetFiber,goals.waterGoal].some(hasPositiveTarget)) ||
    (activeGoalOrbiterIndex===8 && hasPositiveTarget(goals.goalWeight))
  );
  const continueGoalQuestion = () => {
    if(canConfirmCurrentQuestion) {
      setConfirmedGoalSteps(current=>({...current,[activeGoalOrbiterIndex]:confirmationValues[activeGoalOrbiterIndex]}));
      setActiveGoalOrbiterIndex(activeGoalOrbiterIndex+1);
    } else navigateGoalQuestion(activeGoalOrbiterIndex+1);
  };

  const startNewGoal = (source:GoalState = goals) => {
    const fresh = buildGoalsFromProfile(defaultProfile());
    const reset: GoalState = {...fresh, goalBank:source.goalBank, activeGoalId:`new-goal:${crypto.randomUUID()}`,goalSavedAt:"",goalTitle:"",goalIcon:"flag",planDirectionNotes:"",goalStartDate:localDate(today),goalDeadline:"",planDirections:[],primaryGoal:"General Health",secondaryGoal:"",goalMode:"",priorityAreas:[],priorityDistribution:undefined,wholeBodyPriority:false,goalCheckInFrequency:"",muscleGain:"",fatLoss:"",strengthGain:"",benchTarget:"0",squatTarget:"0",deadliftTarget:"0",additionalTargets:[],strengthTargetsVersion:"1",nutritionCustomTargets:[]};
    enteredGoalInfo.current=false;setHasEnteredGoalInfo(false);
    goalsRef.current=reset;
    draftBaseline.current=JSON.stringify(reset);
    window.sessionStorage.setItem(freshGoalDraftKey(),JSON.stringify(reset));
    setGoals(reset);
    setConfirmedGoalSteps({});
    setFurthestGoalQuestion(0);
    setActiveGoalOrbiterIndex(0);
    setSavedMessage("");
  };

  const renderGoalOrbiterRow = (questions: Record<string, ReactNode>) => {
    const goalDirectionCompletion = calculateCompletion([
      selectedDirections,
      goals.primaryGoal,
      goals.secondaryGoal,
      goals.goalMode,
      goals.goalPriorityRanking,
    ]);
    const goalStageCompletion = calculateCompletion([goals.goalCheckInFrequency]);
    const bodyTargetCompletion = calculateCompletion([goals.currentWeight, goals.goalWeight]);
    const weeklyTargetCompletion = calculateCompletion([
      goals.targetWeeklySessions,
      goals.targetWeeklySets,
      goals.targetProtein,
      goals.targetSleep,
    ]);

    const goalStageStatus = goals.goalCheckInFrequency || "Choose a frequency";
    const goalOrbiterCards: Array<{
      completion: number;
      helper: string;
      icon: GoalOrbiterIconName;
      label: string;
      references: string[];
      stat: string;
      targetId: string;
      tone: string;
      wash: string;
    }> = [
      {
        completion: calculateCompletion([goals.goalTitle, goals.goalDeadline]),
        helper: "Name this goal and choose when you want to review it.", icon: "calendar",
        label: "Your Goal & Timeline", references: [], stat: goals.goalDeadline || "Choose a review date",
        targetId: "goal-preface", tone: "border-amber-200/30 bg-amber-300/10 text-amber-50",
        wash: "from-amber-300/26 via-orange-300/12 to-transparent",
      },
      {
        completion: goalDirectionCompletion,
        helper: "Primary and secondary training priorities that steer programming.",
        icon: "compass",
        label: "Goal Direction",
        references: [
          primaryDirection ? `Primary: ${primaryDirection}` : "Primary direction open",
          secondaryDirection ? `Secondary: ${secondaryDirection}` : "Secondary direction optional",
          `${selectedDirections.length}/2 directions selected`,
        ],
        stat: primaryDirection || "Choose direction",
        targetId: "goal-direction",
        tone: "border-cyan-200/28 bg-cyan-300/10 text-cyan-50",
        wash: "from-cyan-300/26 via-blue-300/12 to-transparent",
      },
      { completion: goals.wholeBodyPriority || goals.priorityAreas?.length ? 100 : 0, helper: "Choose body areas you want to prioritize.", icon: "scale", label: "Training Priorities", references: [], stat: goals.wholeBodyPriority ? "Whole body" : goals.priorityAreas?.join(", ") || "Choose areas", targetId: "goal-priority-areas", tone: "border-amber-200/30 text-amber-50", wash: "from-amber-300/24 to-transparent" },
      {
        completion: weeklyTargetCompletion,
        helper: "Choose weekly sessions and time per session, then review a recommended split.",
        icon: "calendar",
        label: "Training Schedule",
        references: [
          `${goals.targetWeeklySessions || 0} sessions/week`,
          `${goals.targetWeeklySets || 0} sets/week`,
          `${goals.targetSleep || 0} hours sleep`,
        ],
        stat: `${goals.targetWeeklySessions || 0} sessions/wk`,
        targetId: "weekly-targets",
        tone: "border-sky-200/28 bg-sky-300/10 text-sky-50",
        wash: "from-sky-300/24 via-violet-300/12 to-transparent",
      },
      {
        completion: timeAllocationReady ? 100 : 0,
        helper: "Allocate your weekly training time to each goal.", icon: "compass", label: "Time per Goal", references: [],
        stat: `${goals.weeklyTimePlan?.totalMinutes || 0} min/week`,targetId: "goal-time-allocation",
        tone: "border-amber-200/30 text-amber-50",wash: "from-amber-300/24 to-transparent",
      },
      {
        completion: goalStageCompletion,
        helper: "Choose how often to review progress toward this goal.",
        icon: "stage",
        label: "Check-in Frequency",
        references: [
          `Timeline: ${goalDeadlineLabel}`,
          goals.goalCheckInFrequency || "Frequency open",
          goals.goalPriorityRanking || "Priority open",
        ],
        stat: goalStageStatus,
        targetId: "goal-stage",
        tone: "border-amber-200/30 bg-amber-300/10 text-amber-50",
        wash: "from-amber-300/26 via-orange-300/12 to-transparent",
      },
      {
        completion: 100,
        helper: "Optional compound lift targets.",
        icon: "signal", label: "Strength Targets", references: [],
        stat: "Set strength targets", targetId: "daily-strength-targets",
        tone: "border-amber-200/30 bg-amber-300/10 text-amber-50",
        wash: "from-amber-300/26 via-orange-300/12 to-transparent",
      },
      {
        completion: calculateCompletion([goals.targetProtein, goals.waterGoal, goals.targetCalories, goals.targetCarbs, goals.targetFat, goals.targetFiber]),
        helper: "Set your own daily nutrition targets and review them with your plan.",
        icon: "nutrition", label: "Nutrition Goals", references: [],
        stat: goals.targetProtein ? `${goals.targetProtein} g protein / day` : "Set daily targets",
        targetId: "nutrition-goals", tone: "border-emerald-200/28 bg-emerald-300/10 text-emerald-50",
        wash: "from-emerald-300/24 via-teal-300/12 to-transparent",
      },
      {
        completion: bodyTargetCompletion,
        helper: "Current weight and goal weight.",
        icon: "scale",
        label: "Body Target Recap",
        references: [
          goals.currentWeight ? `Current ${goals.currentWeight} lb` : "Current weight open",
          goals.goalWeight ? `Goal ${goals.goalWeight} lb` : "Goal weight open",

        ],
        stat: weightDelta ? `${weightDelta > 0 ? "Gain" : "Lose"} ${Math.abs(weightDelta)} lb` : "Target open",
        targetId: "goal-targets",
        tone: "border-emerald-200/28 bg-emerald-300/10 text-emerald-50",
        wash: "from-emerald-300/24 via-teal-300/12 to-transparent",
      },
      {
        completion: 100, helper: "Review your complete goal and its estimated difficulty before saving.",
        icon: "signal", label: "Goal Recap & Difficulty", references: [], stat: "Review and save",
        targetId: "goal-recap", tone: "border-amber-200/30 text-amber-50", wash: "from-amber-300/24 to-transparent",
      },

    ];
    const activeIndex =
      ((activeGoalOrbiterIndex % goalOrbiterCards.length) +
        goalOrbiterCards.length) %
      goalOrbiterCards.length;
    const hasResettableGoal = hasEnteredGoalInfo;
    const missingQuestion = requireSequentialGoalEditing
      ? questionRequirements.findIndex((requirement, index) => index < activeIndex && !requirement.complete)
      : -1;
    const activeBankGoal = goals.goalBank?.find(entry => entry.id === goals.activeGoalId);
    const savedStart = goals.goalStartDate ? new Date(`${goals.goalStartDate}T12:00:00`) : activeBankGoal ? new Date(activeBankGoal.createdAt) : today;
    const goalStart = Number.isFinite(savedStart.getTime()) ? savedStart : today;
    const goalStartLabel = goalStart.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
    const goalEnd = goals.goalDeadline ? new Date(`${goals.goalDeadline}T12:00:00`) : null;
    const goalDurationDays = goalEnd && Number.isFinite(goalEnd.getTime())
      ? Math.round((Date.UTC(goalEnd.getFullYear(),goalEnd.getMonth(),goalEnd.getDate()) - Date.UTC(goalStart.getFullYear(),goalStart.getMonth(),goalStart.getDate())) / 86400000)
      : null;
    return (
      <section className={styles.goalOrbitSurface}>
        <div className={styles.goalOrbitHeader}>
          <p className={styles.goalRowEyebrow}><Flag aria-hidden="true" className={styles.eyebrowBackdropIcon} /><span>Your goals</span></p><button type="button" className={styles.restartGoal} disabled={!hasResettableGoal} data-active={hasResettableGoal} aria-label="Start a new goal" title="Start a new goal" aria-haspopup="dialog" onClick={()=>{if(enteredGoalInfo.current)setPendingGoalLeave({reset:true});}}><RotateCcw aria-hidden="true"/></button>
          <h2 className={styles.goalQuestionTitle} data-locked={missingQuestion >= 0}>{goalOrbiterCards[activeIndex].label}{activeIndex===2&&<span className={styles.checkInTitleInfo}><GoalChoiceInfo title="How training emphasis applies">
              <div className={styles.trainingDistributionHelp}><p>Your time-per-goal split stays separate. These percentages guide the work within each chosen goal.</p><dl>{selectedDirections.map(direction=><div key={direction}><dt>{direction}</dt><dd>{priorityGoalRecommendation(direction,goals)}</dd></div>)}</dl><p>These are planning preferences. Your selected program still needs to be reviewed for exercises and workload.</p></div>
            </GoalChoiceInfo></span>}{activeIndex === 8 && <button type="button" className={styles.checkInTitleInfo} popoverTarget="body-target-information" aria-label="About body target estimates"><Info aria-hidden="true"/></button>}{activeIndex === 7 && <button type="button" className={styles.checkInTitleInfo} aria-label="Nutrition estimate assumptions" aria-haspopup="dialog" onClick={()=>setNutritionHelpOpen(true)}><Info aria-hidden="true"/></button>}{activeIndex === 0 && <button type="button" className={styles.checkInTitleInfo} aria-label="Ideas for creating a goal" aria-haspopup="dialog" onClick={() => setGoalIdeasOpen(true)}><Info aria-hidden="true" /></button>}{activeIndex === 6 && <button type="button" className={styles.checkInTitleInfo} aria-label="About strength targets" aria-haspopup="dialog" onClick={() => setStrengthHelpOpen(true)}><Info aria-hidden="true" /></button>}{activeIndex === 5 && <button type="button" className={styles.checkInTitleInfo} aria-label="About check-in frequency" aria-haspopup="dialog" onClick={() => setCheckInHelpOpen(true)}><Info aria-hidden="true" /></button>}</h2>
          <nav className={styles.goalOrbitIndicators} aria-label="Goal category indicators" onPointerDown={event => event.stopPropagation()} onPointerUp={event => event.stopPropagation()}>
            {goalOrbiterCards.map((card, index) => (
              <button
                key={card.label}
                type="button"
                aria-label={`Show ${card.label}`}
                aria-pressed={activeIndex === index}
                data-current-step={index === (questionRequirements.some(requirement=>!requirement.complete) ? questionRequirements.findIndex(requirement=>!requirement.complete) : questionRequirements.length - 1)}
                disabled={!canOpenGoalQuestion(index)}
                onClick={() => navigateGoalQuestion(index)}
                title={card.label}
              ><GoalOrbiterIcon name={card.icon} className="h-5 w-5" /></button>
            ))}
          </nav>
          <nav className={styles.goalQuestionArrows} aria-label="Goal question navigation">
            {activeIndex > 0 ? <button type="button" aria-label="Previous goal question" onClick={() => setActiveGoalOrbiterIndex(activeIndex - 1)}><ChevronLeft aria-hidden="true" /></button> : <span className={styles.questionArrowPlaceholder} aria-hidden="true"/>}
            <span className={styles.questionProgressLabel} data-lead={activeIndex === (questionRequirements.some(requirement=>!requirement.complete) ? questionRequirements.findIndex(requirement=>!requirement.complete) : questionRequirements.length-1)} aria-label={`Question ${activeIndex + 1} of ${goalOrbiterCards.length}`}><span aria-hidden="true">{Array.from(`Question ${activeIndex + 1} of ${goalOrbiterCards.length}`).map((letter,index)=><span className={styles.questionCountLetter} key={index} style={{animationDelay:`${index*.095}s`}}>{letter===" "?"\u00a0":letter}</span>)}</span></span>
            {activeIndex < goalOrbiterCards.length - 1 ? <button type="button" aria-label="Next goal question" disabled={!canConfirmCurrentQuestion && !canOpenGoalQuestion(activeIndex + 1)} className={(canConfirmCurrentQuestion || canOpenGoalQuestion(activeIndex + 1)) && activeIndex === furthestGoalQuestion ? styles.availableQuestionNext : undefined} onClick={continueGoalQuestion}><ChevronRight aria-hidden="true" />{activeIndex===0 && activeIndex===furthestGoalQuestion && canOpenGoalQuestion(1) && <GoalPromptParticles/>}</button> : <span className={styles.questionArrowPlaceholder} aria-hidden="true"/>}
          </nav>
        </div>

        <div className={styles.goalOrbitStage}>
          <article key={activeIndex} className={styles.goalOrbitCard} aria-current="page" aria-label={`Active ${goalOrbiterCards[activeIndex].label}`}>
              {activeIndex > 0 && <div className={styles.activeGoalContext} aria-label="Current goal and date range">
                <div className={styles.activeGoalNameRow}><strong className={styles.questionTitleArtwork}><span className={styles.goalNameBackdropIcons} aria-hidden="true">{selectedDirections.slice(0,2).map((direction,index)=>{const Icon=directionIndicatorIcons[direction];return <Icon key={direction} data-priority={index}/>;})}</span>{goals.goalTitle?.trim() || "Name your goal in question 1"}</strong></div>
                <span className={styles.goalContextDateRange}><span className={styles.goalContextDate} style={{color:calendarMonthColor(goalStart.getMonth())}}><span className={styles.goalDateMonth}><CalendarMonthIcon month={goalStart.getMonth()}/>{goalStart.toLocaleDateString("en-US",{month:"long"})}</span> {goalStart.getDate()}</span><span aria-hidden="true">–</span>{goalEnd && Number.isFinite(goalEnd.getTime()) ? <span className={styles.goalContextDate} style={{color:calendarMonthColor(goalEnd.getMonth())}}><span className={styles.goalDateMonth}><CalendarMonthIcon month={goalEnd.getMonth()}/>{goalEnd.toLocaleDateString("en-US",{month:"long"})}</span> {goalEnd.getDate()}</span> : <span>Choose a target date</span>}{goalDurationDays !== null && goalDurationDays >= 0 && <span>· {goalDurationDays} {goalDurationDays === 1 ? "day" : "days"}</span>}</span>
              </div>}
            <div className={styles.goalQuestionContent} onPointerDown={event => event.stopPropagation()} onPointerUp={event => event.stopPropagation()}>
              <fieldset disabled={missingQuestion >= 0} aria-label={missingQuestion >= 0 ? `Complete question ${missingQuestion + 1} to unlock this question` : undefined} className={`m-0 min-w-0 border-0 p-0 ${styles.goalAnswerFieldset}`}>
                {questions[goalOrbiterCards[activeIndex].targetId]}
              </fieldset>
              {[6].includes(activeIndex) && <div className={styles.goalConfirmationRow}><button type="button" disabled={missingQuestion >= 0 || (activeIndex === 3 && ![goals.targetWeeklySessions,goals.sessionMinutes,goals.targetWeeklySets].every(hasPositiveTarget)) || (activeIndex === 7 && ![goals.targetCalories,goals.targetProtein,goals.targetCarbs,goals.targetFat,goals.targetFiber,goals.waterGoal].some(hasPositiveTarget)) || (activeIndex === 8 && !hasPositiveTarget(goals.goalWeight))} onClick={()=>{setConfirmedGoalSteps(current=>({...current,[activeIndex]:confirmationValues[activeIndex]}));setActiveGoalOrbiterIndex(activeIndex+1);}}>{activeIndex === 8 ? "Looks good" : activeIndex === 6 && !hasStrengthTarget ? "Skip" : "Next"}<ChevronRight aria-hidden="true"/></button></div>}

            </div>
          </article>
        </div>
      </section>
    );
  };

  const updateGoal = <K extends keyof GoalState>(key: K, value: GoalState[K]) => {
    setGoals((current) => {
      if (key === "primaryGoal" || key === "goalMode") {
        const primary = value as GoalId;
        return { ...current, ...normalizeGoals({ ...current, planDirections: [primary, ...current.planDirections.filter(id => id !== primary)].slice(0, 2) }) };
      }
      if (key === "secondaryGoal") return { ...current, ...normalizeGoals({ ...current, planDirections: [current.primaryGoal, ...(value && value !== current.primaryGoal ? [value as GoalId] : [])] }) };
      return { ...current, [key]: value };
    });
    setSavedMessage("");
  };

  const markPlanDirectionScrolling = () => {
    setPlanDirectionScrolling(true);
    if (planDirectionScrollTimerRef.current) {
      window.clearTimeout(planDirectionScrollTimerRef.current);
    }
    planDirectionScrollTimerRef.current = window.setTimeout(() => {
      setPlanDirectionScrolling(false);
    }, 420);
  };

  const centerPlanDirection = useCallback((index: number, behavior: ScrollBehavior = "smooth", middle = false) => {
    const slider = planDirectionSliderRef.current;
    if (!slider) return;
    const cards = Array.from(slider.querySelectorAll<HTMLElement>("[data-direction-index]"));
    const count = cards.length / 3;
    const candidates = cards.filter(card => Number(card.dataset.directionIndex) === index);
    const center = slider.getBoundingClientRect().left + slider.clientWidth / 2;
    const initial = slider.dataset.centered !== "true";
    const card = middle || initial ? cards[count + index] : candidates.reduce<HTMLElement | undefined>((nearest, candidate) => {
      const distance = (element: HTMLElement) => Math.abs(element.getBoundingClientRect().left + element.offsetWidth / 2 - center);
      return !nearest || distance(candidate) < distance(nearest) ? candidate : nearest;
    }, undefined);
    if (!card) return;
    slider.dataset.centered = "true";
    slider.scrollTo({
      left: slider.scrollLeft + card.getBoundingClientRect().left - slider.getBoundingClientRect().left - (slider.clientWidth - card.offsetWidth) / 2,
      behavior: middle || initial || window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : behavior,
    });
  }, []);
  useEffect(() => {
    const slider = planDirectionSliderRef.current;
    if (!slider) return;
    const observer = new ResizeObserver(() => centerPlanDirection(highlightedDirection, "instant"));
    observer.observe(slider);
    centerPlanDirection(highlightedDirection);
    return () => observer.disconnect();
  }, [highlightedDirection, centerPlanDirection]);
  const scrollPlanDirection = (direction: "left" | "right") => {
    const count = directionOptions.length;
    if (!count) return;
    setHighlightedDirection(current => (current + (direction === "left" ? -1 : 1) + count) % count);
  };
  const togglePlanDirection = (direction: GoalId) => {
    if (!selectedDirections.includes(direction) && selectedDirections.length >= 2) {
      setDirectionLimitOpen(true);
      return;
    }
    setGoals((current) => {
      const currentDirections = normalizePlanDirections(
        current.planDirections,
        current.goalMode,
      );
      const alreadySelected = currentDirections.includes(direction);
      const nextDirections = alreadySelected
        ? currentDirections.filter((item) => item !== direction)
        : currentDirections.length >= 2
          ? currentDirections
          : [...currentDirections, direction];

      if (!alreadySelected && currentDirections.length >= 2) {
        setPlanDirectionMessage("Choose up to 2 priorities.");
        return current;
      }

      setPlanDirectionMessage(
        nextDirections.length
          ? "Primary guides your plan. Secondary adds a supporting focus."
          : "Choose up to 2 priorities.",
      );
      setSavedMessage("");

      return {
        ...current,
        ...(!alreadySelected && direction === "Build Muscle" && !current.muscleGain ? {muscleGain: String(Math.min(2,goalDirectionLimits(current.goalStartDate,current.goalDeadline).muscleGain))} : {}),
        goalMode: nextDirections[0] || current.goalMode,
        planDirections: nextDirections,
        primaryGoal: nextDirections[0] || current.primaryGoal,
        secondaryGoal: nextDirections[1] || "",
      };
    });
  };

  const swapGoalDirections = () => {
    setGoals(current => {
      const [first, second] = normalizePlanDirections(current.planDirections, current.goalMode);
      if (!first || !second) return current;
      return { ...current, planDirections: [second, first], primaryGoal: second, secondaryGoal: first, goalMode: second };
    });
    setSavedMessage("");
  };

  const saveGoals = useCallback((candidate: GoalState = goals) => {
    let recentLiftHistory = {};
    try {recentLiftHistory=recentBenchmarks(readStatsWorkoutLogs());} catch { /* Preserve manually recorded benchmark context when history needs review. */ }
    const benchmarkProfile=asRecord(readLocal("soundFitnessProfile"));
    candidate=applyStrengthBenchmarkFloors(candidate,strengthBenchmarkValues(applyBenchmarkEdits(withProfileBenchmarks(recentLiftHistory,benchmarkProfile),benchmarkProfile.benchmarkHistoryEdits as BenchmarkEdits),benchmarkProfile));
    const nextDirections = normalizePlanDirections(candidate.planDirections, candidate.goalMode);
    const stepsGoal = candidate.stepsGoal || candidate.targetSteps;
    const remainingDrafts=readGoalDrafts().filter(draft=>draft.id!==candidate.activeGoalId);
    const nextGoals = {
      ...candidate, ...normalizeGoals(boundedDailyTargets(candidate)), editorDraft:remainingDrafts[0]||null,editorDrafts:remainingDrafts,
      bodyCompositionReference: candidate.bodyCompositionReference || profileCompositionReference(benchmarkProfile),
      planDirections: nextDirections,
      goalStartDate: candidate.goalStartDate || localDate(),
      targetSteps: stepsGoal,
      stepsGoal,
      updatedAt: new Date().toISOString(),
    };
    const storedProfile = asRecord(readLocal("soundFitnessProfile"));
    const nextProfile = {
      ...storedProfile,
      primaryGoal: nextGoals.primaryGoal,
      secondaryGoal: nextDirections[1] || "",
      goalMode: nextDirections[0] || candidate.goalMode,
      planDirections: nextDirections,
      trainingPriorityAreas: nextGoals.priorityAreas || [],
      trainingPriorityDistribution: nextGoals.priorityDistribution,
      wholeBodyPriority: Boolean(nextGoals.wholeBodyPriority),
      goalDeadline: candidate.goalDeadline,
      goalMilestones: candidate.goalMilestones,
      goalPriorityRanking: candidate.goalPriorityRanking,
      motivationFocus: candidate.motivationFocus,
      goalMotivation: candidate.motivationFocus,
      planDirectionNotes: candidate.planDirectionNotes,
      currentWeight: candidate.currentWeight,
      goalWeight: candidate.goalWeight,
      stepsGoal,
      waterGoal: candidate.waterGoal,
      sessionsPerWeek: candidate.targetWeeklySessions,
      sleepGoal: candidate.targetSleep,
    };

    let savedGoals: GoalState;
    try { savedGoals = saveGoalsRecord(nextGoals, nextProfile, { account: accountRef.current, generation: generationRef.current, version: goalsVersionRef.current, allowDraft: true }); } catch (error) { setSavedMessage(error instanceof Error ? error.message : "Goals could not be saved."); return; }
    goalsVersionRef.current = planningRecordVersion(planningKeys.goals);
      accountRef.current = planningOwner(); generationRef.current = planningAccountGeneration();
    const previousBank = savedSnapshot ? (JSON.parse(savedSnapshot) as GoalState).goalBank || [] : [];
    const newlyCompleted = savedGoals.goalBank?.find(entry => entry.completedAt && !previousBank.some(previous => previous.id === entry.id && previous.completedAt));
    if (newlyCompleted) setGoalCelebration(`${newlyCompleted.title} complete — well done!`);
    window.sessionStorage.removeItem(freshGoalDraftKey());
    draftBaseline.current=JSON.stringify(savedGoals);
    goalsRef.current=savedGoals;
    setGoals(savedGoals);
    setSavedSnapshot(JSON.stringify(savedGoals));
    setProfile(getProfileSnapshot());
    setSavedMessage("");
    return savedGoals;
  }, [goals, savedSnapshot]);


  const directionLimits = goalDirectionLimits(goals.goalStartDate, goals.goalDeadline);
  const directionMetrics: Partial<Record<GoalId, { key: keyof GoalState; label: string; max: number }>> = {
    "Build Muscle": { key: "muscleGain", label: "Muscle to gain (lb)", max: directionLimits.muscleGain },
    "Lose Fat": { key: "fatLoss", label: "Fat to lose (lb)", max: directionLimits.fatLoss },
  };
  const activeDirectionGroup = directionGroups.find(group => group.ids.includes(directionOptions[highlightedDirection]?.id)) ?? directionGroups[0];
  const DirectionGroupIcon = activeDirectionGroup.icon;
  const directionContent=(<section
          id="goal-direction"
          className="scroll-mt-28 overflow-visible"
        >{(
            <div className="relative">
              <nav className={styles.directionCategoryNavigation} aria-label="Highlight goal direction options">
                <button type="button" aria-label="Highlight previous goal direction" onClick={() => scrollPlanDirection("left")}><ChevronLeft aria-hidden="true" /></button>
                <h3 className={styles.directionGroupHeading} style={{"--category-color":activeDirectionGroup.color} as CSSProperties}>
                  <span className={styles.directionGroupTitleArt}><DirectionGroupIcon aria-hidden="true"/><span>{activeDirectionGroup.title}</span></span>
                </h3>
                <button type="button" aria-label="Highlight next goal direction" onClick={() => scrollPlanDirection("right")}><ChevronRight aria-hidden="true" /></button>
              </nav>
              <div
                ref={planDirectionSliderRef}
                onScroll={markPlanDirectionScrolling}
                onScrollEnd={() => centerPlanDirection(highlightedDirection, "instant", true)}
                style={planDirectionScrollbarStyle}
                className={styles.directionSelectionRail}
              >
                {Array.from({length: 3}, (_, cycle) => directionGroups.map(group => (
                  <div key={`${cycle}-${group.title}`} className={styles.directionCategoryGroup} role="group" aria-label={group.title}>
                    <div className={styles.directionGroupCards}>
                    {group.ids.map(id => {
                    const optionIndex = directionOptions.findIndex(goal => goal.id === id);
                    const goal = directionOptions[optionIndex];
                    const selectedIndex = selectedDirections.indexOf(goal.id);
                    const isActive = selectedIndex >= 0;
                    const metric = isActive ? directionMetrics[goal.id] : undefined;
                    const style = planDirectionVisualStyles[goal.id];

                    return (
                      <div key={`${cycle}-${goal.id}`} data-direction-index={optionIndex} data-direction={goal.id} data-highlighted={highlightedDirection === optionIndex} data-choice-rank={isActive ? selectedIndex + 1 : selectedDirections.length === 1 ? 2 : 1} className={`${styles.directionChoice} relative w-[126px] shrink-0 snap-center sm:w-[140px]`} data-selection-rank={isActive ? selectedIndex + 1 : undefined}>
                      {isActive && <><span className={styles.directionSelectionRank}><strong>{selectedIndex + 1}<sup>{selectedIndex === 0 ? "st" : "nd"}</sup></strong><span>selection</span></span><span aria-hidden="true" className={styles.directionParticles}>{Array.from({length: selectedIndex === 0 ? 9 : 6}, (_, particle) => <i key={particle} style={{"--particle-index": particle} as CSSProperties} />)}</span></>}
                      <button
                        type="button"
                        aria-pressed={isActive}
                        aria-label={isActive ? `Deselect ${goal.id}` : `Select ${goal.id}`}
                        onClick={() => { setHighlightedDirection(optionIndex); centerPlanDirection(optionIndex); togglePlanDirection(goal.id); }}
                        data-highlighted={highlightedDirection === optionIndex}
                        className={`${styles.directionIconCard} ${isActive ? styles.directionIconCardSelected : ""}`}
                      >

                        <span
                          aria-hidden="true"
                          className={styles.directionCardIcon}
                          hidden={Boolean(metric)}
                        >
                          {style.icon}
                        </span>
                        {isActive && <ChevronDown aria-hidden="true" className={styles.directionExpandArrow} style={{transform: "rotate(180deg)"}} />}
                        <span className={styles.directionCardLabel}>{goal.id}</span>
                      </button>
                      {metric && <div id={`direction-target-${cycle}-${goal.id.replace(/ /g, "-")}`} className={styles.directionGoalDial}>
                        <GoalScheduleDial openArc arcDegrees={270} label={metric.label} unit={metric.label.includes("(lb)") ? "lb" : metric.label.includes("(°)") ? "°" : "min"} min={0} max={metric.max} step={metric.key === "muscleGain" || metric.key === "fatLoss" ? 0.5 : 1} value={String(goals[metric.key] ?? "0")} centerIcon={style.icon} onChange={value => updateGoal(metric.key, value)} />
                      </div>}
                      {isActive && <div className={styles.directionSwapSlot}>
                        {selectedDirections.length === 2 && <button type="button" className={styles.directionSwap} aria-label={`Swap ${goal.id} priority`} title="Swap primary and secondary" onClick={swapGoalDirections}><ArrowLeftRight aria-hidden="true" /></button>}
                      </div>}
                      <GoalChoiceInfo title={goal.id} text={`${goal.purpose} ${goal.planEffect}`}/>
                      </div>
                    );
                  })}
                    </div>
                  </div>
                )))}
              </div>

              {selectedDirections.length > 0 && <nav className={styles.directionSelectedIndicators} aria-label="Selected goal directions">
                {selectedDirections.map((direction,index) => { const Icon = directionIndicatorIcons[direction]; return <button key={direction} type="button" data-rank={index + 1} aria-current={directionOptions[highlightedDirection]?.id === direction ? "true" : undefined} aria-label={`Show ${index === 0 ? "primary" : "secondary"} selection: ${direction}`} title={direction} onClick={() => {
                  const optionIndex = directionOptions.findIndex(goal => goal.id === direction);
                  if (optionIndex < 0) return;
                  setHighlightedDirection(optionIndex);
                  centerPlanDirection(optionIndex);
                }}><span className={styles.directionIndicatorOrb}><span className={styles.directionIndicatorRank}>{index === 0 ? "1st" : "2nd"}</span><Icon aria-hidden="true" /></span><span className={styles.directionIndicatorName}>{directionShortNames[direction]}</span></button>; })}
              </nav>}


            </div>
          )}</section>);
const setPriorityAreas=(areas:string[])=>{markGoalInput();setGoals(current=>({...current,priorityAreas:areas,priorityDistribution:normalizePriorityDistribution(areas,current.priorityDistribution),wholeBodyPriority:false}));};
const priorityContent = <section className={styles.goalPriorityAreas} aria-label="Areas to prioritize">
<TrainingAreaSelector mode="priority" selected={goals.priorityAreas || []} allowNoConcerns={false} bodyModel={memberGender.toLowerCase() === "female" ? "female" : "male"} onChange={setPriorityAreas} priorityControls={((goals.priorityAreas?.length||0)>0||goals.wholeBodyPriority)?<GoalPriorityAllocation areas={goals.priorityAreas||[]} value={goals.priorityDistribution} onRemove={area=>setPriorityAreas((goals.priorityAreas||[]).filter(item=>item!==area))} onChange={distribution=>{markGoalInput();setGoals(current=>({...current,priorityDistribution:distribution}));}}/>:undefined}/>
{(goals.priorityAreas?.length||0)>0?<p className={styles.priorityAllocationScope}>{(goals.priorityDistribution?.wholeBody??normalizePriorityDistribution(goals.priorityAreas||[]).wholeBody)>0?goals.priorityDistribution?.wholeBody===100?"Whole-body training":"Whole-body training + priority areas":"Selected areas only"}<small>Training emphasis within each goal · 100% total</small></p>:<label className={styles.wholeBodyPriority}><input type="checkbox" checked={Boolean(goals.wholeBodyPriority)} onChange={event=>{const checked=event.target.checked;markGoalInput();setGoals(current=>({...current,wholeBodyPriority:checked,priorityAreas:[],priorityDistribution:checked?{wholeBody:100,areas:{}}:undefined}));}}/>Train my whole body evenly</label>}
</section>;
const profileWeight = goalNumber(getString(memberIdentity, ["currentWeight", "weight"], "")) ?? goalNumber(goals.currentWeight);
const currentWeightLb = profileWeight === null ? null : profileWeight * (metricHeight ? 2.2046226218 : 1);
const displayedGoalWeight = derivedGoalWeight(currentWeightLb,selectedDirections,goals.muscleGain,goals.fatLoss);
const displayUnit = metricHeight ? "kg" : "lb";
const compositionBaseline = profileCompositionReference(asRecord(memberIdentity));
const targetDays = validDateOnly(goals.goalDeadline) ? Math.round((Date.parse(goals.goalDeadline) - Date.parse(goals.goalStartDate || localDate(today))) / 86400000) : 0;
const muscleTarget = selectedDirections.includes("Build Muscle") ? goalNumber(goals.muscleGain) ?? 0 : 0;
const fatTarget = selectedDirections.includes("Lose Fat") ? goalNumber(goals.fatLoss) ?? 0 : 0;
useEffect(()=>{
  if(currentWeightLb===null||displayedGoalWeight===null)return;
  const current=String(Number(currentWeightLb.toFixed(2))),target=String(displayedGoalWeight);
  setGoals(previous=>previous.currentWeight===current&&previous.goalWeight===target?previous:{...previous,currentWeight:current,goalWeight:target});
},[currentWeightLb,displayedGoalWeight]);
const heightMetres = numericHeight !== null ? numericHeight * (metricHeight ? .01 : .0254) : null;
const targetContent = <section className={styles.bodyTargetCompact} aria-label="Body weight target">
  <div className={styles.currentWeightRow}>
    {currentWeightLb !== null && displayedGoalWeight !== null ? <GoalWeightFigure current={currentWeightLb / (metricHeight ? 2.2046226218 : 1)} goal={displayedGoalWeight / (metricHeight ? 2.2046226218 : 1)} muscle={muscleTarget / (metricHeight ? 2.2046226218 : 1)} fat={fatTarget / (metricHeight ? 2.2046226218 : 1)} currentMuscle={goalNumber(compositionBaseline.muscleMass)} bodyFatPercent={goalNumber(compositionBaseline.bodyFat)} muscleEstimated={compositionBaseline.muscleEstimated} fatEstimated={compositionBaseline.fatEstimated} unit={displayUnit}/> : <Link href={ROUTES.dashboard.profile} className="text-center text-amber-200 underline">Add your current weight in Profile</Link>}
  </div>
</section>;
const selector = (key: keyof GoalState, label: string, suffix: string, min: number, max: number, step: number, initial: number, bare = false) =>
  <MetricSliderField key={key} bare={bare} label={label} suffix={suffix} min={min} max={max} step={step} defaultValue={initial} value={String(goals[key] ?? "")} helper="" onChange={value => updateGoal(key, value)} />;
const strengthFocused = selectedDirections.some(direction => ["Build Muscle", "Strength"].includes(direction));
const shortGoalWindow = targetDays > 0 && targetDays < 14;
const losingWeight = displayedGoalWeight !== null && currentWeightLb !== null && displayedGoalWeight < currentWeightLb;
const baseSuggestedSessions=shortGoalWindow?2:strengthFocused?3:5;
const suggestedSessions=baseSuggestedSessions;
const suggestedMinutes=(shortGoalWindow?30:strengthFocused?(losingWeight?50:45):30);
const scheduleContext = JSON.stringify({directions:selectedDirections,areas:goals.priorityAreas,distribution:goals.priorityDistribution,wholeBody:goals.wholeBodyPriority,start:goals.goalStartDate,end:goals.goalDeadline,currentWeight:currentWeightLb,goalWeight:displayedGoalWeight,muscle:goals.muscleGain,fat:goals.fatLoss,strength:goals.strengthGain});
const estimatedTrainingSessions = targetDays > 0 ? Math.round(targetDays / 7 * (Number(goals.targetWeeklySessions) || 0)) : 0;
const estimatedTrainingMinutes = estimatedTrainingSessions * (Number(goals.sessionMinutes) || 0);
const scheduleDiffers = Number(goals.targetWeeklySessions) !== suggestedSessions || Number(goals.sessionMinutes) !== suggestedMinutes;
const weeklyMinutes = (Number(goals.targetWeeklySessions)||0)*(Number(goals.sessionMinutes)||0);
const updateSchedule = (key:"targetWeeklySessions"|"sessionMinutes",value:string) => {
  markGoalInput();
  setGoals(current=>({...current,[key]:value,trainingScheduleSource:"custom",trainingScheduleContext:scheduleContext}));
};
const weeklyContent = <section className={styles.trainingScheduleCompact}>
  <div className={styles.scheduleDialRow}>
    <GoalScheduleDial weeklySegments label="Weekly sessions" unit="/ week" value={goals.targetWeeklySessions} min={1} max={7} step={1} onChange={value=>updateSchedule("targetWeeklySessions",value)}/>
    <GoalScheduleDial label="Time per session" unit="min" value={goals.sessionMinutes||""} min={5} max={150} step={5} onChange={value=>updateSchedule("sessionMinutes",value)}/>
  </div>
  <p className={styles.scheduleRecommendation}>Suggested schedule · <strong>{suggestedSessions} × {suggestedMinutes} min/session</strong></p>
  {scheduleDiffers&&<button type="button" className={styles.useScheduleSuggestion} onClick={()=>{markGoalInput();setGoals(current=>({...current,targetWeeklySessions:String(suggestedSessions),sessionMinutes:String(suggestedMinutes),trainingScheduleSource:"recommended",trainingScheduleContext:scheduleContext}));}}>Use suggested schedule</button>}
  <GoalWeeklyTimeSplit directions={selectedDirections} totalMinutes={weeklyMinutes} recommendationOnly/>
  {targetDays>0&&<p className={styles.scheduleTotals}><strong>≈ {estimatedTrainingSessions} sessions · {estimatedTrainingMinutes.toLocaleString()} min total</strong></p>}
</section>;
const allocationContent = <GoalWeeklyTimeSplit directions={selectedDirections} value={goals.weeklyTimePlan} totalMinutes={weeklyMinutes} onChange={plan=>{markGoalInput();setGoals(current=>({...current,weeklyTimePlan:plan}));}}/>;
const dailyStrengthContent = <section>
  {selectedDirections.includes("Strength") && <div className={styles.strengthDirectionReminder} data-rank={selectedDirections.indexOf("Strength") + 1}>
    <Dumbbell aria-hidden="true"/><div><strong>Strength · your {selectedDirections.indexOf("Strength") === 0 ? "1st" : "2nd"} goal</strong><span>Set the lifts and targets you want to work toward here.</span></div>
  </div>}
  <GoalDailyTargetRail goals={goals} profile={memberIdentity} onBenchmarkEdit={(id,row,edit)=>{
  const current=asRecord(readLocal("soundFitnessProfile"));
  updateMemberProfile({...current,benchmarkHistoryEdits:{...asRecord(current.benchmarkHistoryEdits),[`${id}:${row.sessionId}`]:edit}},planningRecordVersion(planningKeys.profile),planningAccountGeneration());
}} onChange={updateGoal} onAdditionalChange={additionalTargets => setGoals(current => ({...current,additionalTargets}))} /></section>;
const goalDurationDays = validDateOnly(goals.goalDeadline)
  ? Math.round((Date.parse(goals.goalDeadline) - Date.parse(goals.goalStartDate || localDate(today))) / 86400000)
  : 0;
const milestoneContent = <section id="goal-stage" aria-label="Goal check-ins">
  <GoalCheckInChoiceRail start={goals.goalStartDate||localDate(today)} end={goals.goalDeadline} value={stepConfirmed(5)?goals.goalCheckInFrequency||"":""} onSelect={value=>{updateGoal("goalCheckInFrequency",value);setConfirmedGoalSteps(current=>({...current,5:JSON.stringify([value,goals.goalStartDate,goals.goalDeadline])}));}}/>
  {stepConfirmed(5)&&goalCheckInOptions(goals.goalStartDate||localDate(today),goals.goalDeadline).some(option=>option.value===goals.goalCheckInFrequency)&&<GoalCheckInDates start={goals.goalStartDate||localDate(today)} end={goals.goalDeadline} frequency={goals.goalCheckInFrequency||""}/>}
</section>;
const calorieSuggestion = goalCalorieSuggestion({
  weightLb: currentWeightLb,
  goalWeightLb: displayedGoalWeight,
  heightCm: heightMetres === null ? null : heightMetres * 100,
  age: memberAge,
  gender: memberGender,
  days: targetDays,
  directions: selectedDirections,
});
const suggestedNutrition=calculateNutritionSuggestions(currentWeightLb,calorieSuggestion?.calories ?? null,goals.targetCalories);
useEffect(()=>{
  if(!sessionScheduleReady || goals.weeklyTimePlan?.totalMinutes===String(weeklyMinutes)) return;
  setGoals(current=>({...current,weeklyTimePlan:{totalMinutes:String(weeklyMinutes),strengthMinutes:current.weeklyTimePlan?.strengthMinutes||"0",goals:current.weeklyTimePlan?.goals||{}}}));
},[weeklyMinutes,sessionScheduleReady,goals.weeklyTimePlan?.totalMinutes]);
// Prefill recommendations only for unanswered fields; manual choices remain authoritative.
useEffect(() => {
  if (activeGoalsOrbiterRowIndex !== 1) return;
  const patch: Partial<GoalState> = {};
  if (activeGoalOrbiterIndex === 3) {
    Object.assign(patch,goalScheduleDefaults(goals,scheduleContext,suggestedSessions,suggestedMinutes));
  }
  if (activeGoalOrbiterIndex === 7 && calorieSuggestion && currentWeightLb) {
    Object.assign(patch,nutritionSuggestionDefaults(goals,suggestedNutrition));
  }
  if (Object.keys(patch).length) setGoals(current => ({...current,...patch}));
}, [activeGoalsOrbiterRowIndex,activeGoalOrbiterIndex,goals.targetWeeklySessions,goals.sessionMinutes,goals.trainingScheduleSource,goals.trainingScheduleContext,scheduleContext,goals.goalCheckInFrequency,goals.targetCalories,suggestedSessions,suggestedMinutes,goalDurationDays,calorieSuggestion?.calories,currentWeightLb,goals.targetProtein,goals.targetCarbs,goals.targetFat,goals.targetFiber,goals.waterGoal,goals.nutritionDefaultsVersion,goals.nutritionCustomTargets?.join(",")]);
const nutritionContent = <section aria-label="Daily nutrition targets">
  <div className="mb-2 px-2 text-center">
    {calorieSuggestion ? <>

    </> : <p className="text-xs text-slate-300">Complete your adult Profile details, goal weight, direction and future target date for a calorie estimate.</p>}
  </div>
  <GoalDailyTargetRail nutrition nutritionCalculation={calorieSuggestion?.calculation} nutritionSuggestions={suggestedNutrition} goals={goals} onChange={(key,value)=>setGoals(current=>nutritionTargetChoice(current,key as keyof typeof nutritionTargetLimits,value,suggestedNutrition))} nutritionWeightLb={currentWeightLb ?? undefined} maintenanceCalories={calorieSuggestion?.maintenance} />
</section>;
const prefaceContent = <section className={styles.goalPreface} aria-label="Goal name and timeline">
  <GoalNameField attention={!goals.goalTitle?.trim()} icon={goals.goalIcon} onIconChange={icon=>{markGoalInput();updateGoal("goalIcon",icon);}} value={goals.goalTitle || ""} onChange={value => {markGoalInput();updateGoal("goalTitle",value);}} directions={selectedDirections} />
  <GoalTimelinePicker start={goals.goalStartDate || localDate(today)} end={goals.goalDeadline} today={today} directions={selectedDirections} attention={Boolean(goals.goalTitle?.trim()) && (!validDateOnly(goals.goalDeadline) || goals.goalDeadline < localDate(today))} onChange={(start,end)=>{markGoalInput();setGoals(current=>({...current,goalStartDate:start,goalDeadline:end}));}}/>
</section>;
const bankDrafts=readGoalDrafts();
const bankEntries = validGoalBank(publishedGoals.goalBank) ? publishedGoals.goalBank : [];
const goalBankContent = <section className={styles.goalBank} aria-label="Goal Bank">
  <header className={styles.goalBankHeader}><p className={styles.goalRowEyebrow}><Trophy aria-hidden="true" className={styles.eyebrowBackdropIcon} /><span>Your progress log</span></p><h2 className={styles.goalQuestionTitle}>Goal Bank</h2></header>
  {goalCelebration && <p key={goalCelebration} className={styles.goalCelebration} role="status">✦ {goalCelebration} ✦</p>}

  <div className={styles.goalBankList}>
    {([false, true] as const).map(completed => <section key={String(completed)} aria-label={completed ? "Completed goals" : "Active goals"}>
      <h3><button type="button" className={styles.goalBankGroupToggle} aria-expanded={openGoalBankGroup === (completed ? "completed" : "working")} aria-controls={completed ? "completed-goal-rows" : "working-goal-rows"} onClick={()=>{setOpenGoalBankGroup(completed ? "completed" : "working");setExpandedBankGoal(null);}}>{completed ? "Completed" : "Working towards"}<ChevronDown aria-hidden="true" style={{transform:openGoalBankGroup === (completed ? "completed" : "working") ? "rotate(180deg)" : undefined}}/></button></h3>
      {openGoalBankGroup === (completed ? "completed" : "working") && <div id={completed ? "completed-goal-rows" : "working-goal-rows"} className={styles.goalBankThreeRows}>
      {!bankEntries.some(entry=>Boolean(entry.completedAt)===completed) && <p className="py-3 text-center text-sm text-slate-400">{completed?"No completed goals yet.":"No goals in progress yet."}</p>}
      <GoalBankPager label={completed?"Completed goals":"Working goals"}>{bankEntries.filter(entry => Boolean(entry.completedAt) === completed).map(entry => <article key={entry.id} className={styles.goalBankItem} data-expanded={false}>
        <GoalBankSummaryRow title={entry.title} leadingIcon={entry.snapshot?.goalIcon?<GoalIdentityIcon name={entry.snapshot.goalIcon}/>:undefined} titleIcons={<span className={styles.goalNameBackdropIcons} aria-hidden="true">{(entry.snapshot?.planDirections || []).slice(0,2).map((direction,index)=>{const id=normalizeGoalId(direction);if(!id)return null;const Icon=directionIndicatorIcons[id];return <Icon key={id} data-priority={index}/>;})}</span>} startDateISO={entry.snapshot?.goalStartDate || entry.createdAt.slice(0,10)} startDate={validDateOnly(entry.snapshot?.goalStartDate || "") ? new Date(`${entry.snapshot!.goalStartDate}T12:00:00`).toLocaleDateString(undefined,{month:"short",day:"numeric",year:"numeric"}) : new Date(entry.createdAt).toLocaleDateString(undefined,{month:"short",day:"numeric",year:"numeric"})} expanded={expandedBankGoal === entry.id} controls={`bank-detail-${entry.id}`} onToggle={() => setExpandedBankGoal(current => current === entry.id ? null : entry.id)} flag={<button type="button" role="radio" aria-checked={publishedGoals.activeGoalId === entry.id} aria-label={`Make ${entry.title} the active goal`} disabled={completed || !entry.snapshot} className={styles.goalActiveFlag} title={completed ? "Completed goal" : publishedGoals.activeGoalId === entry.id ? "Active goal" : "Make active goal"} onClick={() => {
          if (publishedGoals.activeGoalId === entry.id) return;
          try {
            const selected=activateSavedGoal(entry.id,{account:accountRef.current,generation:generationRef.current,version:goalsVersionRef.current});
            goalsVersionRef.current=planningRecordVersion(planningKeys.goals);
            setSavedSnapshot(JSON.stringify(selected));setSavedMessage("");setProfile(getProfileSnapshot());
          }
          catch (error) { setSavedMessage(error instanceof Error ? error.message : "Could not activate this goal."); }
        }}><Flag aria-hidden="true" /></button>}>

        </GoalBankSummaryRow>
        {expandedBankGoal === entry.id && createPortal(<dialog id={`bank-detail-${entry.id}`} className={`${styles.fullGoalRecapDialog} ${styles.bankRecapDialog}`} aria-label={`Review ${entry.title}`} ref={node=>{if(node&&!node.open)node.showModal();}} onCancel={()=>setExpandedBankGoal(null)} onPointerDown={event=>event.stopPropagation()} onPointerUp={event=>event.stopPropagation()} onClick={event=>event.stopPropagation()}><button type="button" className={styles.fullRecapClose} aria-label="Close goal details" onClick={()=>setExpandedBankGoal(null)}>×</button>
          {entry.snapshot ? <GoalRecap onSavedRecord={()=>setSavedSnapshot(JSON.stringify(readPlanning(planningKeys.goals,{})))} goalId={entry.id} goals={{...entry.snapshot,goalTitle:entry.title,planDirections:entry.snapshot.planDirections || []} as GoalState} currentWeightLb={Number(entry.snapshot.currentWeight)>0?Number(entry.snapshot.currentWeight):null} targetWeightLb={Number(entry.snapshot.goalWeight)>0?Number(entry.snapshot.goalWeight):null} displayUnit={displayUnit} startDate={entry.snapshot.goalStartDate || entry.createdAt.slice(0,10)}/> : <div><h2>{entry.title}</h2><p className="whitespace-pre-line">{entry.target}</p></div>}
        </dialog>,document.body)}
      </article>)}</GoalBankPager>
      </div>}
    </section>)}
    <section aria-label="Draft goals"><h3><button type="button" className={styles.goalBankGroupToggle} aria-expanded={openGoalBankGroup==="drafts"} aria-controls="draft-goal-rows" onClick={()=>{setOpenGoalBankGroup("drafts");setExpandedBankGoal(null);}}>Drafts<ChevronDown aria-hidden="true" style={{transform:openGoalBankGroup==="drafts"?"rotate(180deg)":undefined}}/></button></h3>
    {openGoalBankGroup==="drafts" && <div id="draft-goal-rows"><GoalBankPager label="Draft goals">{bankDrafts.map(bankDraft=><article className={styles.bankDraftCard}><div><span><NotebookPen aria-hidden="true"/>Draft goal</span><strong>{bankDraft.answers.goalTitle || "Untitled goal"}</strong><small>Not active · unfinished</small></div><button type="button" onClick={()=>{const restored={...buildGoalsFromProfile(defaultProfile()),...bankDraft.answers,goalBank:goals.goalBank} as GoalState;restoreGoalInput(restored);goalsRef.current=restored;draftBaseline.current=JSON.stringify(restored);setGoals(restored);window.sessionStorage.setItem(freshGoalDraftKey(),JSON.stringify(restored));setConfirmedGoalSteps({});setActiveGoalOrbiterIndex(0);setGoalsOrbiterRow(1);}}>Continue draft <ChevronRight aria-hidden="true"/></button></article>)}</GoalBankPager>{!bankDrafts.length && <p className="py-3 text-center text-sm text-slate-400">No draft goals yet.</p>}</div>}</section>
  </div>
</section>;
const shellContent=[renderGoalsHeroRow(),renderGoalOrbiterRow({
  "goal-preface": prefaceContent,
  "goal-direction": directionContent,
  "goal-priority-areas": priorityContent,
  "goal-stage": milestoneContent,
  "goal-targets": targetContent,
  "goal-recap": <div className={styles.goalReview}>
    <GoalRealismMeter targetSummary={<>{muscleTarget > 0 && Number(compositionBaseline.muscleMass) > 0 && <span><strong style={{color:"#4ade80"}}>{compositionBaseline.muscleEstimated ? "≈ " : ""}+{Number((muscleTarget / (metricHeight ? 2.2046226218 : 1) / Number(compositionBaseline.muscleMass) * 100).toFixed(1))}%</strong><small>Muscle gain</small></span>}{fatTarget > 0 && currentWeightLb && Number(compositionBaseline.bodyFat) > 0 && <span><strong style={{color:"#fb7185"}}>{compositionBaseline.fatEstimated ? "≈ " : ""}−{Number((fatTarget / (currentWeightLb * Number(compositionBaseline.bodyFat) / 100) * 100).toFixed(1))}%</strong><small>Fat mass loss</small></span>}{(() => {const lift=([["benchTarget","Bench press"],["squatTarget","Squat"],["deadliftTarget","Deadlift"]] as const).find(([key])=>Number(goals[key])>0);return lift ? <span><strong>{goals[lift[0]]} lb × {goals[`${lift[0]}Reps`] || (selectedDirections[0] === "Strength" ? "5" : "10")}</strong><small>{lift[1]} PR target</small></span> : null;})()}</>} onRecap={()=>setGoalRecapOpen(true)} sessions={goals.targetWeeklySessions} sessionMinutes={goals.sessionMinutes} checkIn={({weekly:"Weekly",fortnightly:"Fortnightly",monthly:"Monthly",twoMonths:"Every two months"} as Record<string,string>)[goals.goalCheckInFrequency || ""]} displayUnit={displayUnit} input={{currentWeightLb, targetWeightLb: displayedGoalWeight, days: targetDays, muscleGainLb: muscleTarget, fatLossLb: fatTarget}} />

    <button type="button" className={styles.goalQuestionSave} onClick={() => {
    const saved=saveGoals();
    if(saved) {
      startNewGoal(saved);
      setGoalsOrbiterRow(1);
      setSavedMessage("Goal saved. Ready to create a new goal.");
    }
  }}>Save goal</button></div>,
  "weekly-targets": weeklyContent,
  "goal-time-allocation": allocationContent,
  "daily-strength-targets": dailyStrengthContent,
  "nutrition-goals": nutritionContent,
}),goalBankContent,
  <div key="proceed-to-plans" className={`${profileStyles.goalsProceedContent} ${styles.plansProceed}`}>
    <ClipboardList aria-hidden="true" className={profileStyles.goalsProceedIcon} />
    <h2>Your next step: training plans</h2>
    <p>Review your plans and choose how to put your goals into action. You can return to update your goals anytime.</p>
    <Link href={ROUTES.dashboard.trainingPlans} className={profileStyles.goalsProceedAction}><ClipboardList aria-hidden="true" className={profileStyles.navigationBackdropIcon} />Proceed to training plans <span aria-hidden="true">›</span></Link>
  </div>
];
const visibleSavedMessage = /^(bench|squat|deadlift) target must be /i.test(savedMessage) ? "" : savedMessage;
return <DashboardExperience headerOnly headerOnlyViewport>
{pendingGoalLeave && createPortal(<dialog className={styles.saveDraftDialog} aria-label="Save goal changes before leaving" ref={node=>{if(node&&!node.open)node.showModal();}} onCancel={()=>setPendingGoalLeave(null)}>
  <NotebookPen className={styles.saveDraftArtwork} aria-hidden="true"/><h2>{editingSavedGoal && !pendingGoalLeave.reset?"Save your goal changes?":"Keep this goal as a draft?"}</h2><p>{editingSavedGoal && !pendingGoalLeave.reset?"Save your edits before leaving, or keep the saved goal as it was.":"Save a draft in Goal Bank before starting over or leaving, or discard these answers."}</p>

  {savedMessage && <p role="alert">{savedMessage}</p>}
  <div className={styles.saveDraftActions}>
  <button type="button" className={styles.saveDraftPrimary} onClick={()=>{try {
    if(editingSavedGoal && !pendingGoalLeave.reset){if(!saveGoals())return;}
    else {saveGoalDraft(goals,{account:accountRef.current,generation:generationRef.current,version:goalsVersionRef.current});goalsVersionRef.current=planningRecordVersion(planningKeys.goals);setSavedSnapshot(JSON.stringify(readPlanning(planningKeys.goals,{})));draftBaseline.current=JSON.stringify(goals);}
    const destination=pendingGoalLeave;setPendingGoalLeave(null);allowGoalLeave.current=true;if(destination.reset)startNewGoal();else if(destination.url)window.location.assign(destination.url);else setGoalsOrbiterRow(destination.row ?? 0);requestAnimationFrame(()=>{allowGoalLeave.current=false;});
  }catch(error){setSavedMessage(error instanceof Error?error.message:"Draft could not be saved.");}}}><Save aria-hidden="true"/>{editingSavedGoal && !pendingGoalLeave.reset?"Save changes":"Save draft"}</button>
  <button type="button" className={styles.saveDraftDiscard} onClick={()=>{const destination=pendingGoalLeave;if(destination.reset){startNewGoal();setPendingGoalLeave(null);return;}const original=JSON.parse(draftBaseline.current) as GoalState;restoreGoalInput(original);goalsRef.current=original;setGoals(original);window.sessionStorage.setItem(freshGoalDraftKey(),JSON.stringify(original));setPendingGoalLeave(null);allowGoalLeave.current=true;if(destination.url)window.location.assign(destination.url);else setGoalsOrbiterRow(destination.row ?? 0);requestAnimationFrame(()=>{allowGoalLeave.current=false;});}}><Trash2 aria-hidden="true"/>{pendingGoalLeave.reset?"Discard and start over":"Discard changes"}</button>
  <button type="button" className={styles.saveDraftKeep} onClick={()=>setPendingGoalLeave(null)}>Keep editing</button></div>
</dialog>,document.body)}

{heroGoalRecapOpen && createPortal(<dialog className={styles.fullGoalRecapDialog} aria-label="Review active saved goal" ref={node=>{if(node&&!node.open)node.showModal();}} onCancel={()=>setHeroGoalRecapOpen(false)} onPointerDown={event=>event.stopPropagation()} onPointerUp={event=>event.stopPropagation()}><button type="button" className={styles.fullRecapClose} aria-label="Close active goal recap" onClick={()=>setHeroGoalRecapOpen(false)}>×</button><GoalRecap onSavedRecord={()=>setSavedSnapshot(JSON.stringify(readPlanning(planningKeys.goals,{})))} goals={{...publishedGoals,planDirections:publishedGoals.planDirections || []} as GoalState} goalId={publishedGoals.activeGoalId} currentWeightLb={Number(publishedGoals.currentWeight)>0?Number(publishedGoals.currentWeight):null} targetWeightLb={Number(publishedGoals.goalWeight)>0?Number(publishedGoals.goalWeight):null} displayUnit={displayUnit} startDate={publishedGoals.goalStartDate || ""}/></dialog>,document.body)}
{goalRecapOpen && createPortal(<dialog className={styles.fullGoalRecapDialog} aria-label="Full goal recap" ref={node=>{if(node&&!node.open)node.showModal();}} onCancel={()=>setGoalRecapOpen(false)} onPointerDown={event=>event.stopPropagation()} onPointerUp={event=>event.stopPropagation()} onClick={event=>event.stopPropagation()}><button type="button" className={styles.fullRecapClose} aria-label="Close full goal recap" onClick={()=>setGoalRecapOpen(false)}>×</button>    <GoalRecap onUpdate={next=>{markGoalInput();setGoals(next);}} goals={{...goals, bodyCompositionReference: goals.bodyCompositionReference || compositionBaseline}} currentWeightLb={currentWeightLb} targetWeightLb={displayedGoalWeight} displayUnit={displayUnit} startDate={goals.goalStartDate || localDate(today)} onEdit={question=>{setGoalRecapOpen(false);setActiveGoalOrbiterIndex(question);}} /></dialog>,document.body)}
{nutritionHelpOpen && createPortal(<dialog className={styles.directionLimitDialog} aria-labelledby="nutrition-assumptions-title" ref={node=>{if(node&&!node.open)node.showModal();}} onCancel={()=>setNutritionHelpOpen(false)} onPointerDown={event=>event.stopPropagation()} onPointerUp={event=>event.stopPropagation()} onClick={event=>event.stopPropagation()}><h2 id="nutrition-assumptions-title">Nutrition estimate assumptions</h2>        <p>Mifflin–St Jeor resting energy × 1.4 assumes low everyday activity. Your current weight, height, age and profile gender supply the equation inputs. Goal weight and time frame inform a limited adjustment when your direction includes fat loss or muscle gain. The starting adjustment is capped at −500 or +250 cal/day and is rounded to 50 cal. This app also keeps the suggestion above estimated resting energy and its 1,200/1,500 cal female/male floor. These are editable estimates, not a required intake or a prediction of muscle gain. Review against actual progress and activity. Protein uses an estimated 1.6 g/kg, fat 30% of intake, carbohydrates the remaining calories, and fiber 14 g per 1,000 cal. Water starts at an editable 64 oz beverage target; it is not an individualized hydration requirement.</p>
        <a className="text-amber-200 underline" href="https://pubmed.ncbi.nlm.nih.gov/2305711/" target="_blank" rel="noreferrer">Equation research</a>
<button type="button" autoFocus onClick={()=>setNutritionHelpOpen(false)}>Got it</button></dialog>,document.body)}
{strengthHelpOpen && createPortal(<dialog className={styles.directionLimitDialog} aria-labelledby="strength-help-title" ref={node=>{if(node&&!node.open)node.showModal();}} onCancel={()=>setStrengthHelpOpen(false)}><Dumbbell aria-hidden="true"/><h2 id="strength-help-title">Strength targets</h2><p>Optional: set a weight and rep goal for any lift you want to improve. Leave weight at zero to keep it inactive. These targets are yours to choose; no benchmark is required.</p><p>Default target reps: 5 for a Strength goal, 10 for other goals. Adjust them to suit your exercise and experience.</p><p>Weight limits reference men’s raw records: bench press 782.6 lb — Julius Maddox; squat 1,081.3 lb — Devonte Lewis; deadlift 1,085.7 lb — Colton Engelbrecht. Checked November 2026.</p><a href="https://www.openpowerlifting.org/records/raw" target="_blank" rel="noopener noreferrer">Record source</a><button type="button" autoFocus onClick={()=>setStrengthHelpOpen(false)}>Got it</button></dialog>,document.body)}
{checkInHelpOpen && createPortal(<dialog className={styles.directionLimitDialog} aria-labelledby="checkin-help-title" ref={node => {if(node&&!node.open)node.showModal();}} onCancel={() => setCheckInHelpOpen(false)}><CalendarCheck aria-hidden="true"/><h2 id="checkin-help-title">How often would you like to check in?</h2><p>Choose when to review your progress and adjust your goal. Regular check-ins follow your goal’s start date, with a final check-in on its complete-by date.</p><button type="button" autoFocus onClick={() => setCheckInHelpOpen(false)}>Got it</button></dialog>,document.body)}
{goalIdeasOpen && createPortal(<dialog className={styles.directionLimitDialog} aria-labelledby="goal-ideas-title" ref={node => { if (node && !node.open) node.showModal(); }} onCancel={() => setGoalIdeasOpen(false)}>
<Flag aria-hidden="true" /><h2 id="goal-ideas-title">Choose a goal you can track</h2>
<p>Give one goal a clear name, a start date, and a target date. Choose up to two directions that support it.</p>
<ul className={styles.goalIdeasList}><li><strong>Build strength</strong> — Improve a lift from your recorded baseline.</li><li><strong>Change body composition</strong> — Work toward muscle gain or fat loss over a realistic time frame.</li><li><strong>Improve conditioning</strong> — Build toward a longer walk, run, ride, or other activity.</li><li><strong>Build consistency</strong> — Follow a repeatable weekly training routine.</li><li><strong>Improve mobility</strong> — Track a comfortable movement or range-of-motion target.</li></ul>
<button type="button" autoFocus onClick={() => setGoalIdeasOpen(false)}>Got it</button>
</dialog>, document.body)}
{directionLimitOpen && createPortal(<dialog className={styles.directionLimitDialog} aria-labelledby="direction-limit-title"
  ref={node => { if (node && !node.open) node.showModal(); }}
  onCancel={() => setDirectionLimitOpen(false)}
  onClick={event => { if (event.target === event.currentTarget) { const r = event.currentTarget.getBoundingClientRect(); if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) setDirectionLimitOpen(false); } }}>
  <Flag aria-hidden="true" />
  <h2 id="direction-limit-title">Only a primary and secondary choice are allowed.</h2>
  <p>Deselect one of your current choices to choose a different direction.</p>
  <button type="button" autoFocus onClick={() => setDirectionLimitOpen(false)}>Got it</button>
</dialog>, document.body)}
<section className={styles.shell} data-save-message={visibleSavedMessage ? "true" : undefined} aria-label="Goals orbital command center">
<SessionsCardNavigation horizontalNavigation={activeGoalsOrbiterRowIndex!==1} canNavigate={direction=>direction==="up"?activeGoalsOrbiterRowIndex>0:direction==="down"?activeGoalsOrbiterRowIndex<goalsOrbiterRows.length-1:activeGoalsOrbiterRowIndex===1 && (direction==="left"?activeGoalOrbiterIndex>0:canConfirmCurrentQuestion || canOpenGoalQuestion(activeGoalOrbiterIndex+1))} accentColor="#fbbf24" labelPrefix="goals" showTitle={false} showHorizontalIndicators={false} rows={goalsOrbiterRows.map((row,index)=>({title:row.label,cards:index===1?["Your Goal & Timeline","Goal Direction","Training Priorities","Training Schedule","Time per Goal","Check-in Frequency","Strength Targets","Nutrition Goals","Body Target Recap","Goal Recap & Difficulty"].map(title=>({title,icon:"goals"})):[{title:row.label,icon:"goals"}]}))} row={activeGoalsOrbiterRowIndex} card={activeGoalsOrbiterRowIndex===1?activeGoalOrbiterIndex:0} onRow={setGoalsOrbiterRow} onCard={navigateGoalQuestion} onNavigate={direction=>{if(direction==="up"||direction==="down")moveGoalsOrbiterRow(direction==="up"?-1:1);}} />
<div ref={goalsViewportRef} className={styles.viewport} aria-label="Goals rows" tabIndex={0} onKeyDown={handleGoalsOrbiterKeyDown} onScroll={event=>{const el=event.currentTarget;const next=Math.max(0,Math.min(goalsOrbiterRows.length-1,Math.round(el.scrollTop/el.clientHeight)));if(!allowGoalLeave.current && activeGoalsOrbiterRowIndex===1 && next!==1 && draftBaseline.current && enteredGoalInfo.current && JSON.stringify(goalsRef.current)!==draftBaseline.current){el.scrollTo({top:el.clientHeight,behavior:"instant"});setPendingGoalLeave({row:next});return;}setActiveGoalsOrbiterRow(next);}}>
{shellContent.map((content,index)=><section key={goalsOrbiterRows[index].label} data-goals-shell-row={index} aria-label={goalsOrbiterRows[index].label} className={styles.row}><div className={index===0?styles.heroFrame:styles.rowFrame}><div className={styles.content} data-goals-row-scroll="true"><div className={styles.contentInner}>{content}</div></div></div></section>)}
</div><div className={styles.status} aria-live="polite">
{visibleSavedMessage ? (
          <p className="rounded-2xl border border-emerald-300/20 bg-emerald-300/10 px-4 py-3 text-sm font-bold text-emerald-100">
            {visibleSavedMessage}
          </p>
        ) : null}
{(savedMessage.includes("Goals changed") || savedMessage.includes("account changed")) && <button type="button" className="rounded-xl border border-white/20 px-4 py-2 text-sm" onClick={() => {
          const record = withDailyTargetDefaults({ ...buildGoalsFromProfile(getProfileSnapshot()), ...normalizeGoals(readPlanning(planningKeys.goals, {})) }, asRecord(readLocal("soundFitnessProfile"))) as GoalState;
          goalsVersionRef.current = planningRecordVersion(planningKeys.goals);
      accountRef.current = planningOwner(); generationRef.current = planningAccountGeneration();
          goalsRef.current = record; savedRef.current = JSON.stringify(record);
          setGoals(record); setSavedSnapshot(JSON.stringify(record)); setProfile(getProfileSnapshot()); setSavedMessage("Saved goals reloaded.");
        }}>Reload saved goals and discard these edits</button>}</div></section></DashboardExperience>;
}
