"use client";
import {occupiesPlanSlot,workoutPlanType,MAX_ACTIVE_PLANS_PER_TYPE} from "@/lib/programs/planType";
import {withNutritionMealPlans} from "@/lib/programs/nutritionMealPlans";
import {readCustomExercises} from "@/lib/localData/workoutData";
import type {ExerciseCatalogItem} from "@/types";
import {activePriorityAreas} from "@/lib/planning/goalPriorityDistribution";

import Link from "next/link";
import {createPortal} from "react-dom";
import {recommendLocationSchedule,parseLocationSchedule} from "@/lib/planning/locationTrainingSchedule";
import { Carrot,Leaf,Fish,WheatOff,MilkOff,NutOff,MoonStar,CookingPot,CircleSlash,ShieldCheck,ClipboardCheck,Plus,Info,X,LayoutGrid,Sparkles,BookOpen,Repeat2,Trophy,Footprints,Bike,Waves,Apple,Cylinder,Snowflake,ArrowUpFromLine,WrapText,StretchHorizontal,Timer,ShoppingBasket,ChevronLeft,ChevronRight,UserRound,CalendarDays,Target,Dumbbell,ClipboardList,Layers,ArrowUpDown,Split,Shuffle,SlidersHorizontal,BicepsFlexed,Flame,Scale,HeartPulse,PersonStanding,Activity,HeartHandshake,TrendingUp } from "lucide-react";
import modalStyles from "./StrengthPlanBuilder.module.css";
import { type CSSProperties, useMemo, useEffect, useRef, useState, useSyncExternalStore } from "react";

import { inspectWorkoutPlans, saveWorkoutPlanConfiguration, capturePlanEditor, exportPlanConfigurationDraft, type PlanEditor } from "@/lib/localData/workoutPlanData";
import { readWorkoutBuilderTemplates } from "@/lib/localData/workoutBuilderData";
import { readPlanDraftArchives, exportPlanDraftArchive, planDraftArchiveReviewJson, type PlanDraftArchiveEditor } from "@/lib/planning/planDraftArchives";
import TrainingPlanGoalSelector from "./TrainingPlanGoalSelector";
import {parseSessionExercises} from "@/lib/programs/sessionExercises";
import {parseProgramExerciseChoices} from "@/lib/programs/exerciseChoices";
import ProgramWorkoutReview from "./ProgramWorkoutReview";
import {painAreas} from "@/lib/training/exerciseAnatomy";
import {programLoadWarnings,workoutMinimumIssue} from "@/lib/programs/workoutSections";
import {programCategory,programCategoryColor,programSplitMetadata,matchesProgramCategory,matchesProgramDetails,type CatalogProgram} from "@/lib/programs/programTaxonomy";
import HydrationLogo from "./HydrationLogo";
import TrainingFinalReview from "./TrainingFinalReview";
import NutritionFinalReview from "./NutritionFinalReview";
import NutritionHydrationStep from "./NutritionHydrationStep";
import {planBuilderSteps as allPlanBuilderSteps,programBuilderSteps,visiblePlanStep,canNavigatePlanStep,restoredPlanBuilderStep as restoreBuilderStep} from "@/lib/programs/planBuilderSteps";
import {applyWorkoutChanges,parseWorkoutChanges,workoutChangesBetween} from "@/lib/programs/workoutSlots";
import {createCustomProgram,parseCustomProgram} from "@/lib/programs/customProgram";
import type {SharedProgram} from "@/lib/programs/types";
import TrainingDaysOrbit from "./TrainingDaysOrbit";
import TrainingSplitOrbit from "./TrainingSplitOrbit";
import ProgramWeekScheduler from "./ProgramWeekScheduler";
import {parseWeeklyWorkoutSchedule,weeklyWorkoutScheduleReady} from "@/lib/planning/weeklyWorkoutSchedule";
import {withCardioProgramming} from "@/lib/programs/cardioProgramming";
import TrainingPlanSavedDialog from "./TrainingPlanSavedDialog";
import PlanRuleInfo from "./PlanRuleInfo";
import {progressionExplanations,progressionStatus,guardrailExplanations,guardrailStatus} from "@/lib/programs/planRuleExplanations";
import {programRuleRecommendations} from "@/lib/programs/programRuleRecommendations";
import {planGuardrails,parsePlanGuardrails} from "@/lib/programs/planGuardrails";
import {workoutVariations} from "@/lib/programs/workoutVariations";
import ProgramDurationFilters from "./ProgramDurationFilters";
import {recommendProgramPreferences} from "@/lib/programs/programPreferences";
import SharedProgramCatalog from "./SharedProgramCatalog";

import { readSoundFitnessProfileRecord } from "@/lib/profile-storage";
import { recommendPlan, profileTrainingExperience, type RecommendationProfile } from "@/lib/planning/recommendation";
import { readGoals, goalIds, savedGoalsIssue } from "@/lib/planning/goals";
import { planningKeys, planningRecordVersion, planningSnapshot, readPlanning, subscribePlanning } from "@/lib/planning/store";
import { ROUTES } from "@/lib/routes";
import { capturePlanDraftEditor, keepPlanDraft, restorePlanDraft, exportSavedPlanDraft, discardPlanDraft, planDraftPresent, previewPlanDraftImport, confirmPlanDraftImport, type PlanDraftEditor, type PlanFormDraft } from "@/lib/planning/planEditorDraft";
import { createPlanDraftAutosave } from "@/lib/planning/planDraftAutosave";

type Step = typeof allPlanBuilderSteps[number];

const choices = {
  goal: [...goalIds],
  phase: ["Foundation", "Build", "Peak", "Deload"],
  split: [
    "Full Body",
    "Upper / Lower",
    "Push / Pull / Legs",
    "Mixed Split",
    "Any split",
  ],
  weeklyTarget: [
    "1 workout",
    "2 workouts",
    "3 workouts",
    "4 workouts",
    "5 workouts",
    "6 workouts",
    "7 workouts",
    "Any",
  ],
  progression: [
    "Add Reps First",
    "Add Weight First",
    "Double Progression",
    "Coach Controlled",
  ],
};

const dietaryRestrictionVisuals=[{Icon:Carrot,color:'#fb923c'},{Icon:Leaf,color:'#4ade80'},{Icon:Fish,color:'#38bdf8'},{Icon:WheatOff,color:'#fbbf24'},{Icon:MilkOff,color:'#c4b5fd'},{Icon:NutOff,color:'#fb7185'},{Icon:MoonStar,color:'#2dd4bf'},{Icon:CookingPot,color:'#f0abfc'}];
const dietaryRestrictionChoices=['Vegetarian','Vegan','Pescatarian','Gluten-free','Dairy-free','Nut-free','Halal','Kosher'];
const parseDietaryRestrictions=(value:string):string[]=>{try{const list=JSON.parse(value);return Array.isArray(list)?list.filter((item):item is string=>typeof item==='string'&&dietaryRestrictionChoices.includes(item)):[];}catch{return [];}};
const splitDescriptions:Record<string,string>={
  "Full Body":"Each session trains the major muscle groups together. Workouts can vary while keeping whole-body coverage across the week.",
  "Upper / Lower":"Separate upper-body and lower-body sessions. Upper days cover the chest, back, shoulders and arms; lower days cover the legs and glutes.",
  "Push / Pull / Legs":"Push days train the chest, shoulders and triceps. Pull days train the back and biceps. Leg days train the lower body. The sequence can repeat across weeks.",
  "Mixed Split":"Combines different session structures in one program—for example, upper body, lower body and a full-body day. Check the program preview for its exact arrangement.",
  "Any split":"Includes programs using any split. Your chosen categories filter the results; split and days per week prioritize the results; this does not rearrange the program’s workouts.",
};
const splitLabel=(value:string)=>value==="Flexible"?"Any split":value==="Strength + Mobility"?"Mixed Split":value;
const suggestedFocusByGoal: Record<string, string[]> = {
  "Strength": ["Strength", "Technique", "Power", "Core"],
  "Build Muscle": ["Hypertrophy", "Strength", "Volume", "Upper Body"],
  "Lose Fat": ["Conditioning", "Full Body", "Core", "Mobility"],
  "Mobility": ["Mobility", "Recovery", "Core", "Technique"],
  "Performance": ["Power", "Strength", "Conditioning", "Technique"],
  "Recovery": ["Technique", "Mobility", "Recovery", "Strength"],
  "Maintain": ["Full Body", "Strength", "Mobility", "Core"],
  "General Health": ["Full Body", "Mobility", "Conditioning", "Core"],
  "Conditioning": ["Conditioning", "Full Body", "Core", "Mobility"],
};

const workoutFocusOptions = [
  "Strength",
  "Hypertrophy",
  "Mobility",
  "Conditioning",
  "Core",
  "Recovery",
  "Technique",
  "Power",
  "Volume",
  "Upper Body",
  "Full Body",
];

const dayNames = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

  function ChoiceGrid({
    value,
    items,
    onSelect,
  }: {
    value: string;
    items: string[];
    onSelect: (value: string) => void;
  }) {
    return (
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => {
          const active = value === item;

          return (
            <button
              key={item}
              type="button"
              onClick={() => onSelect(item)}
              className={`rounded-2xl border p-4 text-left transition ${
                active
                  ? "border-emerald-300 bg-emerald-400/15 shadow-[0_0_28px_rgba(52,211,153,0.18)]"
                  : "border-white/10 bg-slate-950/60 hover:border-cyan-300/40 hover:bg-white/[0.06]"
              }`}
            >
              <p className="font-black text-white">{item}</p>
              <p className="mt-2 text-xs leading-5 text-slate-400">
                {active ? "Selected" : "Tap to choose"}
              </p>
            </button>
          );
        })}
      </div>
    );
  }

export default function StrengthPlanBuilder({embedded=false,programType="Strength",onReturnToMenu}:{onReturnToMenu?:()=>void;embedded?:boolean;programType?:"Strength"|"Cardio"|"Nutrition"|"Recovery"}) {
  const draftSteps=programBuilderSteps(programType);
  const isNutrition=programType==="Nutrition";
  const isRecovery=programType==="Recovery";
  const restoredPlanBuilderStep=(value:string):Step=>{const restored=restoreBuilderStep(value);return isNutrition&&restored==="rules"?"final-review":restored;};
  const [availablePrograms,setAvailablePrograms]=useState<Array<CatalogProgram & {sessionsPerWeek?:number;weeks?:number;difficulty?:number}>|null>(null);
  const [splitInfo,setSplitInfo]=useState<string|null>(null);
  const [catalogCategories,setCatalogCategories]=useState<string[]|undefined>(undefined);
  useSyncExternalStore(subscribePlanning, planningSnapshot, planningSnapshot);
  const goalsIssue = savedGoalsIssue(readPlanning(planningKeys.goals, {}));
  const planRecovery = inspectWorkoutPlans();
  const [requestedStep, setStep] = useState<Step>("choose-plan");
  const [reviewProgram,setReviewProgram]=useState<SharedProgram|null>(null);
  const [completedSteps,setCompletedSteps]=useState<Step[]>([]);
  const [saved, setSaved] = useState(false);
  const [celebrationTitle,setCelebrationTitle]=useState<string|null>(null);
  const [saveSummary, setSaveSummary] = useState<ReturnType<typeof saveWorkoutPlanConfiguration>["assignmentSummary"] | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [weekStart, setWeekStart] = useState("");
  const [error, setError] = useState("");
  const [draftExportStatus, setDraftExportStatus] = useState("");
  const [confirmDiscardDraft, setConfirmDiscardDraft] = useState(false);
  const [assignMatches, setAssignMatches] = useState(false);
  const [importPreview, setImportPreview] = useState<ReturnType<typeof previewPlanDraftImport> | null>(null);
  const importRequestRef = useRef(0);
  const saveInFlight=useRef(false);
  const [isSaving,setIsSaving]=useState(false);
  const [autosaveEnabled, setAutosaveEnabled] = useState(false);
  const [autosaveStatus, setAutosaveStatus] = useState("Draft autosave is off.");
  const [lastAutosavedForm, setLastAutosavedForm] = useState("");
  const autosaveRef = useRef<ReturnType<typeof createPlanDraftAutosave> | null>(null);
  const editorRef = useRef<PlanEditor | null>(null);
  const draftEditorRef = useRef<PlanDraftEditor | null>(null);
  const recommendationInputsRef = useRef<{ templates: ReturnType<typeof readWorkoutBuilderTemplates>; profile: RecommendationProfile } | null>(null);

  const [plan, setPlan] = useState({
    planName: "",
    planPreset:"",
    planGuardrails:"[]",
    dietaryRestrictions:"[]",
    nutritionPerformanceFuel:"false",
    weeklyWorkoutSchedule:"",
    programWeeks:"",
    programDifficulty:"",
    workoutChanges:"",
    customProgram:"",
    catalogProgramId:"",
    catalogProgramVersion:"",
    linkedGoalId:"",
    locationSchedule:"",
    exerciseChoices:"",
    sessionExercises:"",
    createdBy: "You",
    goal: "Strength",
    phase: "Foundation",
    split: "Any split",
    weeklyTarget: "",
    primaryFocus: "Strength",
    secondaryFocus: "Core Stability",
    progression: "",
    notes: "",
  });

  const initialPlanRef=useRef({...plan});
  const linkedBankGoal=readGoals().goalBank?.find(entry=>entry.id===plan.linkedGoalId);
  const linkedGoalStart=linkedBankGoal?.snapshot?.goalStartDate || linkedBankGoal?.createdAt?.slice(0,10);
  const linkedGoalEnd=linkedBankGoal?.reviewDate || linkedBankGoal?.snapshot?.goalDeadline;
  const linkedGoalDays=linkedGoalStart&&linkedGoalEnd ? Math.round((Date.parse(linkedGoalEnd)-Date.parse(linkedGoalStart))/86400000) : undefined;
  const validLinkedGoalDays=linkedGoalDays !== undefined && Number.isFinite(linkedGoalDays) && linkedGoalDays>=0 ? linkedGoalDays : undefined;
  const formatGoalDate=(date:string)=>new Date(`${date}T12:00:00`).toLocaleDateString(undefined,{month:"short",day:"numeric"});
  const weeklyWorkoutCount = Number(plan.weeklyTarget.split(" ")[0]) || 0;
  const recommendationGoal = linkedBankGoal?.snapshot;
  const selectedDirection = goalIds.find(goal => catalogCategories?.includes(goal)) || goalIds.find(goal => goal === plan.goal) || "General Health";
  const structureRecommendation = recommendPlan(readSoundFitnessProfileRecord() as RecommendationProfile,
    recommendationGoal || {primaryGoal:selectedDirection,planDirections:[selectedDirection]});
  const splitColors = ["#38bdf8","#a78bfa","#fb7185","#34d399","#fbbf24"];


  const [trainingDays, setTrainingDays] = useState(
    dayNames.map((day, index) => ({
      day,
      title:
        index === 0
          ? "Lower Body Strength"
          : index === 1
            ? "Upper Body Strength"
            : index === 2
              ? "Mobility + Core"
              : "Full Body Strength",
      focus: index === 2 ? "Mobility" : "Strength",
      notes: "",
    })),
  );

  const customProgram=useMemo(()=>parseCustomProgram(plan.customProgram),[plan.customProgram]);
  const hasChosenProgram=Boolean(plan.catalogProgramId||customProgram);
  const baseLoadedProgram=customProgram || (reviewProgram?.id===plan.catalogProgramId&&String(reviewProgram.version)===plan.catalogProgramVersion?reviewProgram:null);
  const loadedProgram=useMemo(()=>baseLoadedProgram?withNutritionMealPlans(applyWorkoutChanges(withNutritionMealPlans(withCardioProgramming(baseLoadedProgram),parseDietaryRestrictions(plan.dietaryRestrictions)),parseWorkoutChanges(plan.workoutChanges)),parseDietaryRestrictions(plan.dietaryRestrictions),true):null,[baseLoadedProgram,plan.workoutChanges,plan.dietaryRestrictions]);
  const ruleRecommendation=!isNutrition&&loadedProgram?programRuleRecommendations(loadedProgram):null;
 const recoveryOptions=ruleRecommendation?.recoveryOptions;
 const progressionOptions=recoveryOptions??(isRecovery?[]:choices.progression);
  const planBuilderSteps=programBuilderSteps(programType,progressionOptions);
  const step=visiblePlanStep(requestedStep,planBuilderSteps);
  const progression=progressionOptions.length===1?progressionOptions[0]:plan.progression;

  const draftFormJson = JSON.stringify({ savedPlanId: savedId, weekStartDate: weekStart, plan, trainingDays, assignMatches, step });
  const latestSaveForm=useRef(draftFormJson);
  latestSaveForm.current=draftFormJson;
  useEffect(() => {
    if (!autosaveEnabled || !autosaveRef.current || !editorRef.current) return;
    autosaveRef.current.queue(JSON.parse(draftFormJson) as PlanFormDraft, editorRef.current);
  }, [autosaveEnabled, draftFormJson]);

  useEffect(() => {
    if (!autosaveEnabled) return;
    const flush = () => { autosaveRef.current?.flush(); };
    const onVisibility = () => { if (document.visibilityState === "hidden") flush(); };
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", onVisibility);
    return () => { window.removeEventListener("pagehide", flush); document.removeEventListener("visibilitychange", onVisibility); };
  }, [autosaveEnabled]);

  useEffect(() => () => { autosaveRef.current?.flush(); autosaveRef.current?.stop(); }, []);

  useEffect(() => {
    const id = embedded?null:new URLSearchParams(window.location.search).get("plan");
    const inspected = inspectWorkoutPlans();
    const existing = inspected.plans.find(item => item.id === id);
    editorRef.current = capturePlanEditor(existing);
    draftEditorRef.current = capturePlanDraftEditor();
    recommendationInputsRef.current = { templates: readWorkoutBuilderTemplates(), profile: readSoundFitnessProfileRecord() as RecommendationProfile };
    if (inspected.issue) {
      if (id) setSavedId(id);
      setError(inspected.issue);
      return () => { importRequestRef.current += 1; };
    }
    if (id && !existing) { setSavedId(id); setError("This plan is no longer available. Open My Plan to select a current week."); }
    const goals = savedGoalsIssue(readPlanning(planningKeys.goals, {})) ? null : readGoals();
    if(!existing&&!id&&goals){
      const active=goals.goalBank?.find(entry=>entry.id===goals.activeGoalId&&entry.savedAt&&!entry.completedAt);
      if(active)setPlan(current=>({...current,linkedGoalId:active.id,...(active.snapshot?.planDirections?.[0]?{goal:active.snapshot.planDirections[0]}:{})}));
    }
    if (existing) {
      setSavedId(existing.id); setWeekStart(existing.weekStartDate);
      setPlan(current => ({ ...current, ...existing.settings, planGuardrails:existing.settings?.planGuardrails || "[]",weeklyWorkoutSchedule:existing.settings?.weeklyWorkoutSchedule || "",programWeeks:existing.settings?.programWeeks || "",programDifficulty:existing.settings?.programDifficulty || "",workoutChanges:existing.settings?.workoutChanges || "",customProgram:existing.settings?.customProgram || "",catalogProgramId:existing.settings?.catalogProgramId || "",catalogProgramVersion:existing.settings?.catalogProgramVersion || "",planPreset:existing.settings?.planPreset || "",linkedGoalId:existing.settings?.linkedGoalId || "",locationSchedule:existing.settings?.locationSchedule || "",exerciseChoices:existing.settings?.exerciseChoices || "",sessionExercises:existing.settings?.sessionExercises || "", planName: existing.title, goal: existing.goal }));
      const existingSlots = [...existing.days.filter(day => day.kind !== "rest"), ...existing.days.filter(day => day.kind === "rest")].map(day => ({ day: day.dayOfWeek || dayNames[(new Date(`${day.date}T12:00:00`).getDay() + 6) % 7], title: day.title ?? day.focus, focus: day.focus, notes: day.notes }));
      setTrainingDays([...existingSlots, ...dayNames.filter(day => !existingSlots.some(slot => slot.day === day)).map(day => ({ day, title: "", focus: existing.settings?.primaryFocus || "Strength", notes: "" }))]);
    } else if (goals?.primaryGoal) {
      const rec = recommendPlan(readSoundFitnessProfileRecord() as RecommendationProfile, goals);
      const timed=recommendLocationSchedule(readSoundFitnessProfileRecord() as Record<string,unknown>,rec.sessions,Number(goals.sessionMinutes)||45);
      if (embedded || new URLSearchParams(window.location.search).get("recommended") === "1") {
        setPlan(current => ({ ...current, locationSchedule:JSON.stringify(timed), goal: goals.primaryGoal!, phase: rec.phase, primaryFocus: rec.primaryFocus, secondaryFocus: rec.secondaryFocus }));
        setTrainingDays(timed.length ? [...timed.map((slot,index)=>({day:slot.day,title:rec.days.filter(day=>day.training)[index]?.focus || rec.primaryFocus,focus:rec.days.filter(day=>day.training)[index]?.focus || rec.primaryFocus,notes:""})),...dayNames.filter(day=>!timed.some(slot=>slot.day===day)).map(day=>({day,title:"",focus:rec.primaryFocus,notes:""}))] : [...rec.days.filter(day => day.training), ...rec.days.filter(day => !day.training)].map(day => ({ day: day.day, title: day.focus, focus: day.focus, notes: day.notes })));
      } else setPlan(current => ({ ...current, goal: goals.primaryGoal! }));
    }
    return () => { importRequestRef.current += 1; };
  }, []);

  async function savePlan() {
    if(saveInFlight.current)return;
    saveInFlight.current=true;
    setIsSaving(true);
    const savingForm=latestSaveForm.current;
    pauseDraftAutosave();
    setImportPreview(null); importRequestRef.current += 1;
    try {
      if (!editorRef.current || !recommendationInputsRef.current) throw new Error("Wait for your saved planning data to load before saving.");
      if(isNutrition&&!nutritionReady)throw new Error("Review your meal plan and choose a daily hydration amount before saving.");
      if(minimumIssue)throw new Error(minimumIssue);
      if(!isNutrition&&loadedProgram&&!finalRulesReady)throw new Error(isRecovery?"Choose a recovery progression before saving.":"Choose a progression style and guardrail reminders, or None, before saving.");
      if(!isNutrition&&loadedProgram&&!weeklyWorkoutScheduleReady(parseWeeklyWorkoutSchedule(plan.weeklyWorkoutSchedule),loadedProgram))throw new Error("Schedule each workout exactly once per week before saving.");
      const scheduledSlots=!isNutrition&&loadedProgram?parseWeeklyWorkoutSchedule(plan.weeklyWorkoutSchedule):[];
      const configuredDays=loadedProgram?[...new Set(scheduledSlots.map(slot=>slot.day))].map(day=>({day,title:scheduledSlots.filter(slot=>slot.day===day).map(slot=>`Workout ${workoutVariations(loadedProgram)[slot.workoutId]}`).join(" + "),focus:plan.primaryFocus,notes:trainingDays.find(item=>item.day===day)?.notes||""})):visibleTrainingDays;
      let scheduledWorkouts:Parameters<typeof saveWorkoutPlanConfiguration>[0]["scheduledWorkouts"];
      if(!isNutrition&&loadedProgram){
        const [catalog,references,materializer]=await Promise.all([import("@/lib/training/exercisePickerCatalog").then(module=>module.loadExercisePickerCatalog(undefined,readCustomExercises<ExerciseCatalogItem>())),import("@/lib/programs/exerciseReferences"),import("@/lib/programs/materializeProgramSchedule")]);
        scheduledWorkouts=materializer.materializeProgramSchedule(loadedProgram,parseWeeklyWorkoutSchedule(plan.weeklyWorkoutSchedule),parseSessionExercises(plan.sessionExercises),parseProgramExerciseChoices(plan.exerciseChoices),catalog.items,references.resolveProgramExercise,()=>crypto.randomUUID(),new Date().toISOString(),isRecovery?[]:planGuardrails.filter(option=>parsePlanGuardrails(plan.planGuardrails).includes(option.id)).map(option=>option.description));
      }
      if(savingForm!==latestSaveForm.current)throw new Error("The plan changed while preparing workouts. Review your latest choices and save again.");
      const result = saveWorkoutPlanConfiguration({
        scheduledWorkouts,
        planId: savedId, title: plan.planName.trim()||loadedProgram?.title||"Your training plan", goal: plan.goal, weekStartDate: weekStart,
        editor: editorRef.current, assignMatches:isNutrition?false:assignMatches,
        ...recommendationInputsRef.current,
        settings: { ...(loadedProgram?{programDurationWeeks:loadedProgram.weeks}:{}),programType,nutritionPerformanceFuel:plan.nutritionPerformanceFuel,dietaryRestrictions:plan.dietaryRestrictions, planGuardrails:isRecovery?"[]":plan.planGuardrails,weeklyWorkoutSchedule:plan.weeklyWorkoutSchedule,programWeeks:plan.programWeeks,programDifficulty:plan.programDifficulty,workoutChanges:plan.workoutChanges,customProgram:plan.customProgram,catalogProgramId:plan.catalogProgramId,catalogProgramVersion:plan.catalogProgramVersion,planPreset:plan.planPreset, locationSchedule:plan.locationSchedule,exerciseChoices:plan.exerciseChoices,sessionExercises:plan.sessionExercises, linkedGoalId:plan.linkedGoalId, createdBy: plan.createdBy, split: plan.split, weeklyTarget: loadedProgram?`${scheduledSlots.length} workouts`:plan.weeklyTarget, primaryFocus: plan.primaryFocus, secondaryFocus: plan.secondaryFocus, progression, phase: plan.phase, notes: plan.notes,
          ...(isNutrition?{weeklyTarget:"7 days",split:"",phase:"",primaryFocus:loadedProgram?.nutritionDirection||"Sustainable Eating",secondaryFocus:"",progression:"",planGuardrails:"[]",weeklyWorkoutSchedule:"",locationSchedule:"",sessionExercises:"",exerciseChoices:""}:{})
        },
        trainingDays: configuredDays,
      });
      setSavedId(result.plan.id); setWeekStart(result.plan.weekStartDate);setPlan(current=>({...current,planName:result.plan.title}));
      editorRef.current = capturePlanEditor(result.plan);
      setSaveSummary(result.assignmentSummary);
      setSaved(true); setError("");setCelebrationTitle(result.plan.title);
    } catch (cause) { setSaved(false); setError(cause instanceof Error ? cause.message : "Plan could not be saved."); } finally {saveInFlight.current=false;setIsSaving(false);}
  }

  function createAnotherTrainingPlan(){
    pauseDraftAutosave();setCelebrationTitle(null);setPlan({...initialPlanRef.current});setSavedId(null);setWeekStart("");setSaved(false);setSaveSummary(null);setError("");setCatalogCategories(undefined);setReviewProgram(null);setCompletedSteps([]);setStep("choose-plan");setAssignMatches(false);setImportPreview(null);setSplitInfo(null);
    setTrainingDays(dayNames.map(day=>({day,title:"",focus:"Strength",notes:""})));
    editorRef.current=capturePlanEditor();draftEditorRef.current=capturePlanDraftEditor();
    recommendationInputsRef.current={templates:readWorkoutBuilderTemplates(),profile:readSoundFitnessProfileRecord() as RecommendationProfile};
  }
  const visibleTrainingDays = trainingDays.slice(0, weeklyWorkoutCount);

  function downloadDraft(json: string) {
    const url = URL.createObjectURL(new Blob([json], { type: "application/json" }));
    const anchor = document.createElement("a");
    try { anchor.href = url; anchor.download = "sound-fitness-plan-draft.json"; anchor.click(); }
    finally { URL.revokeObjectURL(url); }
  }

  function handleSavedDraft(action: "keep" | "restore" | "export" | "discard") {
    pauseDraftAutosave();
    setImportPreview(null); importRequestRef.current += 1;
    setConfirmDiscardDraft(false);
    try {
      if (!editorRef.current || !draftEditorRef.current) throw new Error("Wait for your planning account to load.");
      if (action === "keep") {
        draftEditorRef.current = keepPlanDraft({ savedPlanId: savedId, weekStartDate: weekStart, plan, trainingDays, assignMatches, step }, editorRef.current, draftEditorRef.current);
        setDraftExportStatus("Draft kept for this account. Use Restore saved draft after returning. Save Plan remains a separate action.");
      } else if (action === "restore") {
        const draft = restorePlanDraft(draftEditorRef.current);
        const form = draft.form;
        setPlan({...form.plan,nutritionPerformanceFuel:form.plan.nutritionPerformanceFuel||"false",dietaryRestrictions:form.plan.dietaryRestrictions||"[]",planGuardrails:form.plan.planGuardrails || "[]",weeklyWorkoutSchedule:form.plan.weeklyWorkoutSchedule || "",programWeeks:form.plan.programWeeks || "",programDifficulty:form.plan.programDifficulty || "",workoutChanges:form.plan.workoutChanges || "",customProgram:form.plan.customProgram || "",linkedGoalId:form.plan.linkedGoalId || "",locationSchedule:form.plan.locationSchedule || "",exerciseChoices:form.plan.exerciseChoices || "",sessionExercises:form.plan.sessionExercises || "",planPreset:form.plan.planPreset || "",catalogProgramId:form.plan.catalogProgramId || "",catalogProgramVersion:form.plan.catalogProgramVersion || ""}); setTrainingDays(form.trainingDays); setSavedId(form.savedPlanId); setWeekStart(form.weekStartDate);
        setAssignMatches(form.assignMatches); setStep(restoredPlanBuilderStep(form.step));setCompletedSteps(draftSteps.slice(0,draftSteps.indexOf(restoredPlanBuilderStep(form.step)))); editorRef.current = draft.editor;
        setSaved(false); setSaveSummary(null); setError("");
        setDraftExportStatus("Saved draft restored into the form. Review your choices, then Save Plan when ready.");
      } else if (action === "discard") {
        draftEditorRef.current = discardPlanDraft(draftEditorRef.current);
        setConfirmDiscardDraft(false);
        setDraftExportStatus("Saved draft discarded. Your open form and saved plans are unchanged.");
      } else {
        downloadDraft(exportSavedPlanDraft(draftEditorRef.current));
        setDraftExportStatus("Saved draft download requested for review. Your open form and saved plans are unchanged.");
      }
    } catch (cause) { setDraftExportStatus(cause instanceof Error ? cause.message : "Saved draft is unavailable. Your open form is preserved."); }
  }

  function exportDraft() {
    try {
      if (!editorRef.current) throw new Error("Wait for your planning account to load before exporting.");
      const json = exportPlanConfigurationDraft({ savedPlanId: savedId, weekStartDate: weekStart, plan, trainingDays, assignMatches, step }, editorRef.current);
      downloadDraft(json);
      setDraftExportStatus("Draft download requested. This file preserves the open form for review; it does not save or activate a plan.");
    } catch (cause) { setDraftExportStatus(cause instanceof Error ? cause.message : "Draft export is unavailable. Your form is preserved."); }
  }

  function openForm(): PlanFormDraft {
    return { savedPlanId: savedId, weekStartDate: weekStart, plan, trainingDays, assignMatches, step };
  }

  function pauseDraftAutosave() {
    autosaveRef.current?.stop(); autosaveRef.current = null;
    setAutosaveEnabled(false); setAutosaveStatus("Draft autosave is off. Your open form is available to keep or export.");
  }

  function toggleDraftAutosave() {
    if (autosaveEnabled) {
      const savedLatest = autosaveRef.current?.flush();
      autosaveRef.current?.stop(); autosaveRef.current = null; setAutosaveEnabled(false);
      if (savedLatest) setAutosaveStatus("Draft autosave paused. Latest queued edits were kept locally.");
      return;
    }
    try {
      if (!editorRef.current || !draftEditorRef.current) throw new Error("Wait for your planning account to load.");
      setImportPreview(null); importRequestRef.current += 1; setConfirmDiscardDraft(false);
      const controller = createPlanDraftAutosave(draftEditorRef.current, {
        saved: (editor, form) => { draftEditorRef.current = editor; setLastAutosavedForm(JSON.stringify(form)); setAutosaveStatus("Draft kept locally. Cloud sync status appears above."); },
        failed: message => { setAutosaveEnabled(false); setAutosaveStatus(`Autosave stopped: ${message} Your open form is preserved; export it before leaving.`); },
      });
      autosaveRef.current = controller;
      controller.queue(openForm(), editorRef.current);
      if (controller.flush()) setAutosaveEnabled(true);
    } catch (cause) { pauseDraftAutosave(); setAutosaveStatus(cause instanceof Error ? cause.message : "Autosave could not start. Export your open form."); }
  }

  async function previewDraftFile(file: File) {
    pauseDraftAutosave();
    const request = ++importRequestRef.current;
    setImportPreview(null); setConfirmDiscardDraft(false);
    try {
      if (!editorRef.current || !draftEditorRef.current) throw new Error("Wait for your planning account to load.");
      if (file.size > 200000) throw new Error("Choose a plan draft JSON file under 200 KB.");
      const originalForm = openForm();
      const editor = editorRef.current; const draftEditor = draftEditorRef.current;
      const json = await file.text();
      if (request !== importRequestRef.current) return;
      setImportPreview(previewPlanDraftImport(json, originalForm, editor, draftEditor));
      setDraftExportStatus("Import preview ready. Your open form has not changed.");
    } catch (cause) {
      if (request === importRequestRef.current) setDraftExportStatus(cause instanceof Error ? cause.message : "Draft import is unavailable. Your open form is preserved.");
    }
  }

  function handleArchivedDraft(archive: PlanDraftArchiveEditor, action: "export" | "review") {
    pauseDraftAutosave();
    setImportPreview(null); importRequestRef.current += 1;
    setConfirmDiscardDraft(false);
    try {
      if (action === "export") {
        downloadDraft(exportPlanDraftArchive(archive));
        setDraftExportStatus("Exact archived draft download requested. Your open form and saved records are unchanged.");
      } else {
        if (!editorRef.current || !draftEditorRef.current) throw new Error("Wait for your planning account to load.");
        setImportPreview(previewPlanDraftImport(planDraftArchiveReviewJson(archive), openForm(), editorRef.current, draftEditorRef.current, archive));
        setDraftExportStatus("Archived draft preview ready. Review the preview before replacing your open form as a new plan.");
      }
    } catch (cause) { setDraftExportStatus(cause instanceof Error ? cause.message : "Archived draft is unavailable. Your open form is preserved."); }
  }

  function applyImportedDraft() {
    try {
      if (!importPreview) return;
      const form = confirmPlanDraftImport(importPreview, openForm());
      setPlan({...form.plan,nutritionPerformanceFuel:form.plan.nutritionPerformanceFuel||"false",dietaryRestrictions:form.plan.dietaryRestrictions||"[]",planGuardrails:form.plan.planGuardrails || "[]",weeklyWorkoutSchedule:form.plan.weeklyWorkoutSchedule || "",programWeeks:form.plan.programWeeks || "",programDifficulty:form.plan.programDifficulty || "",workoutChanges:form.plan.workoutChanges || "",customProgram:form.plan.customProgram || "",linkedGoalId:form.plan.linkedGoalId || "",locationSchedule:form.plan.locationSchedule || "",exerciseChoices:form.plan.exerciseChoices || "",sessionExercises:form.plan.sessionExercises || "",planPreset:form.plan.planPreset || "",catalogProgramId:form.plan.catalogProgramId || "",catalogProgramVersion:form.plan.catalogProgramVersion || ""}); setTrainingDays(form.trainingDays); setSavedId(null); setWeekStart(form.weekStartDate);
      setAssignMatches(false); setStep(restoredPlanBuilderStep(form.step));setCompletedSteps(draftSteps.slice(0,draftSteps.indexOf(restoredPlanBuilderStep(form.step)))); editorRef.current = { ...importPreview.editor, displayedPlan: undefined };
      setSaved(false); setSaveSummary(null); setError(""); setImportPreview(null);
      setDraftExportStatus("Draft loaded as a new plan. Review current Goals, dates, workouts and workload before Save Plan. Matching workouts is off until you choose it.");
    } catch (cause) { setDraftExportStatus(cause instanceof Error ? cause.message : "Draft could not be loaded. Your open form is preserved."); }
  }

  function update(field: keyof typeof plan, value: string) {
    setSaved(false);

    setPlan((prev) => {
      if (field === "goal") {
        const nextSuggestedFocus =
          suggestedFocusByGoal[value]?.[0] || prev.primaryFocus;

        return {
          ...prev,
          goal: value,
          primaryFocus: nextSuggestedFocus,
        };
      }

      return { ...prev, [field]: value };
    });
  }

  function updateTrainingDay(
    index: number,
    field: "day" | "title" | "focus" | "notes",
    value: string,
  ) {
    setSaved(false);
    setTrainingDays((prev) =>
      prev.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [field]: value } : item,
      ),
    );
  }

  const [structureFilters,setStructureFilters]=useState({split:"all",frequency:"all"});
  useEffect(()=>{setStep(current=>restoredPlanBuilderStep(current));},[programType]);

  useEffect(()=>{if(step!=="structure")return;setStructureFilters({split:!plan.split?"all":programType!=="Strength"?"all":["Flexible","Any split"].includes(plan.split)?"all":plan.split==="Full Body"?"Full body":["Strength + Mobility","Mixed Split"].includes(plan.split)?"Mixed split":plan.split,frequency:programType==="Nutrition"?"all":weeklyWorkoutCount?String(weeklyWorkoutCount):"all"});},[step,plan.split,weeklyWorkoutCount,programType]);
  const dayProgramCount=(days?:number)=>availablePrograms?.filter(program=>matchesProgramCategory(program,programType,catalogCategories||[])&&(!days||program.sessionsPerWeek===days)).length;
  const dietaryProgramCount=(restriction:string)=>availablePrograms?.filter(program=>matchesProgramCategory(program,"Nutrition",catalogCategories||[])&&matchesProgramDetails(program,{dietary:restriction})).length;
  const splitProgramCount=(value:string)=>availablePrograms?.filter(program=>matchesProgramCategory(program,programType,catalogCategories||[])&&matchesProgramDetails(program,{split:programType!=="Strength"||value==="Any split"?"all":value==="Full Body"?"Full body":value==="Mixed Split"?"Mixed split":value})).length;
  const availableProgramCount=availablePrograms?.filter(program=>matchesProgramCategory(program,programType,catalogCategories||[])&&(programType!=="Nutrition"||parseDietaryRestrictions(plan.dietaryRestrictions).every(restriction=>matchesProgramDetails(program,{dietary:restriction})))).length;
  const preferenceCandidates=availablePrograms?.filter(program=>matchesProgramCategory(program,programType,catalogCategories||[])&&(programType!=="Nutrition"||parseDietaryRestrictions(plan.dietaryRestrictions).every(restriction=>matchesProgramDetails(program,{dietary:restriction}))))||[];
  const preferenceRecommendation=recommendProgramPreferences(preferenceCandidates,validLinkedGoalDays,profileTrainingExperience(readSoundFitnessProfileRecord() as RecommendationProfile).level||undefined,recommendationGoal?.planDirections||[selectedDirection]);
  useEffect(()=>{
    if(step!=="preferences")return;
    setPlan(current=>{
      const programWeeks=String(Math.min(16,Number(current.programWeeks)||preferenceRecommendation.weeks));
      const programDifficulty=current.programDifficulty||String(preferenceRecommendation.difficulty);
      if(programWeeks===current.programWeeks&&programDifficulty===current.programDifficulty)return current;
      return {...current,programWeeks,programDifficulty};
    });
  },[step,preferenceRecommendation.weeks,preferenceRecommendation.difficulty]);
  const structureMatches=Boolean(loadedProgram&&Boolean(catalogCategories?.length)&&matchesProgramCategory(loadedProgram,programType,catalogCategories||[]));
 const ruleStatus=isRecovery?"This preference guides your sessions. Your saved exercise times and reps stay as entered.":progressionStatus;
 const recommendedProgramRef=useRef<string|null>(null);
 useEffect(()=>{
  if(isNutrition||!baseLoadedProgram)return;
  const previous=recommendedProgramRef.current;
  if(previous===baseLoadedProgram.id)return;
  recommendedProgramRef.current=baseLoadedProgram.id;
  const recommendation=programRuleRecommendations(baseLoadedProgram);
  setPlan(current=>{
   const options=recommendation.recoveryOptions??choices.progression;
   const progression=!previous&&options.includes(current.progression)?current.progression:recommendation.progression;
   const selected=parsePlanGuardrails(current.planGuardrails).filter(id=>id!=='recovery');
   const reminders=isRecovery?[]:previous||!selected.length?recommendation.guardrails:selected;
   return {...current,progression,planGuardrails:JSON.stringify(reminders)};
  });
 },[baseLoadedProgram?.id,isNutrition,isRecovery]);
 const visibleGuardrails=[...planGuardrails.filter(option=>option.id!=='recovery'),{id:'none',label:'None',description:'Do not add guardrail reminders to this plan.'}];
 const hydrationDays=loadedProgram?.activities.filter(a=>a.kind==="hydration")||[];
 const hydrationReady=hydrationDays.length>0&&hydrationDays.every(a=>(a.hydrationOunces||0)>0);
 const nutritionReady=hasChosenProgram&&hydrationReady&&Boolean(loadedProgram?.activities.some(a=>a.kind==="meal"));
 const finalRulesReady=isNutrition?nutritionReady:Boolean(progressionOptions.includes(progression)&&progression!=="Coach Controlled"&&(isRecovery||parsePlanGuardrails(plan.planGuardrails).length));
  const loadWarnings=useMemo(()=>loadedProgram&&!isNutrition?
    programLoadWarnings(loadedProgram,parseSessionExercises(plan.sessionExercises),parseProgramExerciseChoices(plan.exerciseChoices),painAreas(readSoundFitnessProfileRecord())):[],
    [loadedProgram,isNutrition,plan.sessionExercises,plan.exerciseChoices]);
  const minimumIssue=useMemo(()=>loadedProgram&&!isNutrition?workoutMinimumIssue(loadedProgram,parseSessionExercises(plan.sessionExercises)):"",[loadedProgram,isNutrition,plan.sessionExercises]);
  const canSaveTrainingPlan=Boolean(!minimumIssue&&finalRulesReady&&loadedProgram&&(isNutrition||weeklyWorkoutScheduleReady(parseWeeklyWorkoutSchedule(plan.weeklyWorkoutSchedule),loadedProgram))&&!goalsIssue&&!planRecovery.issue&&!isSaving);
  const currentStepReady=({"choose-plan":Boolean(catalogCategories?.length),structure:Boolean(catalogCategories?.length),preferences:Boolean(plan.programWeeks),"select-program":hasChosenProgram&&structureMatches,"review-plan":hasChosenProgram&&Boolean(loadedProgram?.activities.length)&&!minimumIssue,focus:hasChosenProgram&&Boolean(plan.primaryFocus),execution:programType==="Nutrition"?hasChosenProgram&&hydrationReady:hasChosenProgram&&weeklyWorkoutScheduleReady(parseWeeklyWorkoutSchedule(plan.weeklyWorkoutSchedule),loadedProgram),rules:hasChosenProgram&&Boolean((plan.planName.trim()||loadedProgram?.title)&&finalRulesReady),"final-review":canSaveTrainingPlan})[step];
  const unlockedSteps=savedId&&!completedSteps.length?planBuilderSteps:completedSteps;
  const canVisitStep=(target:Step)=>!embedded||canNavigatePlanStep(target,step,unlockedSteps,hasChosenProgram,currentStepReady,planBuilderSteps);
  const visitStep=(target:Step)=>{if(!canVisitStep(target))return;if(planBuilderSteps.indexOf(target)===planBuilderSteps.indexOf(step)+1&&currentStepReady)setCompletedSteps(current=>current.includes(step)?current:[...current,step]);setStep(target);};
  const chosenCategory=loadedProgram?programCategory(loadedProgram).label:"";
  const chosenIcons:Record<string,typeof BookOpen>={"Build Muscle":BicepsFlexed,"Build Strength":Dumbbell,"General Fitness":HeartPulse,"Muscular Endurance":Repeat2,Powerlifting:Trophy,"Walking & Hiking":Footprints,Running:Activity,Cycling:Bike,Swimming:Waves,Rowing:Activity,"Mixed Cardio":HeartPulse,"Speed & Agility":TrendingUp,Sprinting:TrendingUp,Track:Activity,"Jump Higher":TrendingUp,"Explosive Power":Flame,Tennis:Activity,Basketball:Activity,Football:Activity,Golf:Target,Volleyball:Activity,Pickleball:Activity,"Racquet Endurance":Repeat2,Mobility:PersonStanding,Flexibility:StretchHorizontal,"Foam Rolling":Cylinder,"Cold Therapy":Snowflake,"Leg Elevation":ArrowUpFromLine,Compression:WrapText,"Nutrition Foundations":Apple,"Fat Loss":Flame,"Gentle Loss":Flame,"Sustainable Eating":Apple,"Gentle Gain":BicepsFlexed,"Muscle Gain":BicepsFlexed,"Weight Maintenance":Scale,"Training Fuel & Performance":Activity,"Meal Planning & Preparation":ShoppingBasket,Hydration:HydrationLogo};
  const ReviewIcon=chosenIcons[chosenCategory] || BookOpen;
  const archivedDrafts = readPlanDraftArchives();
  const inputClass =
    "mt-2 w-full rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3 text-sm text-white outline-none focus:border-emerald-400";

  return (
    <main data-program-creator="true" data-embedded={embedded || undefined} className={`${embedded ? modalStyles.embedded : ""} min-h-screen bg-[radial-gradient(circle_at_top,_rgba(56,189,248,0.16),_transparent_30%),linear-gradient(180deg,#020617_0%,#0f172a_100%)] text-white`}>
      {celebrationTitle&&<TrainingPlanSavedDialog nutrition={isNutrition} title={celebrationTitle} onClose={()=>setCelebrationTitle(null)} onCreateAnother={planRecovery.plans.filter(item=>occupiesPlanSlot(item)&&workoutPlanType(item)===programType).length<MAX_ACTIVE_PLANS_PER_TYPE?createAnotherTrainingPlan:undefined} onReturn={()=>{setCelebrationTitle(null);if(onReturnToMenu)onReturnToMenu();else window.location.assign("/dashboard/training-plans");}}/>}
      {splitInfo && createPortal(<dialog className={modalStyles.splitInfoDialog} aria-label={`About ${splitInfo}`} ref={node=>{if(node&&!node.open)node.showModal();}} onCancel={()=>setSplitInfo(null)} onClick={event=>{if(event.target===event.currentTarget)setSplitInfo(null);}}><button type="button" className={modalStyles.splitInfoClose} aria-label="Close split explanation" onClick={()=>setSplitInfo(null)}><X/></button><h2>{(()=>{const Icon=[PersonStanding,ArrowUpDown,Split,StretchHorizontal,LayoutGrid][choices.split.indexOf(splitInfo)] || LayoutGrid;return <Icon aria-hidden="true"/>;})()}<span>{splitInfo}</span></h2><p>{splitDescriptions[splitInfo]}</p></dialog>,document.body)}
      {embedded && <nav className={modalStyles.stepNav} aria-label={programType+" plan questions"}><button type="button" aria-label="Previous plan question" disabled={step === "choose-plan"} onClick={()=>setStep((planBuilderSteps)[Math.max(0,planBuilderSteps.indexOf(step)-1)])}><ChevronLeft/></button><span className={modalStyles.stepStatus} aria-live="polite"><strong>{({"choose-plan":"Choose your categories","select-program":"Choose your program","review-plan":programType==="Nutrition"?"Meal plan":customProgram?"Build your program":"Review your plan",structure:programType==="Nutrition"?"Dietary restrictions":"Weekly structure",preferences:"Duration & difficulty",focus:"Training focus",execution:programType==="Nutrition"?"Hydration":"Schedule workouts",rules:"Progression rules","final-review":"Final review"})[step]}</strong><small>Question {planBuilderSteps.indexOf(step)+1} of {planBuilderSteps.length}</small></span><button type="button" aria-label="Next plan question" disabled={step === "final-review" || !currentStepReady} onClick={()=>{setCompletedSteps(current=>current.includes(step)?current:[...current,step]);setStep((planBuilderSteps)[Math.min(planBuilderSteps.length-1,planBuilderSteps.indexOf(step)+1)]);}}><ChevronRight/></button></nav>}
      {planRecovery.issue && <aside role="alert" className="rounded-2xl border border-amber-300/30 p-4 text-amber-200">
        <p>{planRecovery.issue}</p><p className="mt-2">Save Plan is paused. Copy or export your unfinished form before leaving; original plan weeks remain saved.</p>
        <Link href={ROUTES.dashboard.calendar} className="mt-3 block underline">Review and export original plans in Calendar</Link>
      </aside>}
      <section className="mx-auto grid w-full max-w-[1120px] gap-6 px-4 py-8 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">

          <section data-builder-intro="true" className="rounded-[40px] border border-white/10 bg-[radial-gradient(circle_at_18%_8%,rgba(52,211,153,0.18),transparent_32%),linear-gradient(135deg,rgba(15,23,42,0.96),rgba(2,6,23,0.98))] p-6 shadow-2xl lg:p-8">
            <p className="text-[11px] font-black uppercase tracking-[0.3em] text-emerald-300">
              Create Plan
            </p>

            <h1 className="mt-4 text-4xl font-black lg:text-5xl">
              Build a training week.
            </h1>

            <p className="mt-4 max-w-2xl text-sm leading-6 text-slate-300">
              Choose the goal first, then the app suggests a smarter focus for
              the plan.
            </p>


            <div className="mt-6 flex flex-wrap gap-2">
              {planBuilderSteps.map((key,index)=>[key,`${index+1}. ${({"choose-plan":"Categories",structure:programType==="Nutrition"?"Dietary restrictions":"Structure",preferences:"Duration & difficulty","select-program":"Program","review-plan":programType==="Nutrition"?"Meal plan":"Review plan",execution:programType==="Nutrition"?"Hydration":"Schedule workouts",rules:"Rules","final-review":"Final review"})[key]}`]).map(([key,label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => visitStep(key as Step)}
                  disabled={!canVisitStep(key as Step)}
                  aria-label={label}
                  aria-pressed={step === key}
                  data-complete={unlockedSteps.includes(key as Step)}
                  style={key==="review-plan"&&loadedProgram?{"--step-icon-color":programCategoryColor(loadedProgram)} as import("react").CSSProperties:undefined}
                  title={label}
                  className={embedded ? modalStyles.stepIndicator : `rounded-2xl px-4 py-2 text-xs font-black uppercase tracking-[0.13em] transition ${
                    step === key
                      ? "bg-cyan-400 text-slate-950"
                      : "border border-white/10 bg-white/[0.04] text-slate-300 hover:border-cyan-300/40"
                  }`}
                >
                  {embedded && step===key && <span className={modalStyles.stepParticles} aria-hidden="true"><i/><i/><i/></span>}
                  {embedded ? (()=>{const Icon=({"choose-plan":ClipboardList,"select-program":BookOpen,"review-plan":ReviewIcon,structure:CalendarDays,preferences:Timer,focus:Target,execution:programType==="Nutrition"?HydrationLogo:Dumbbell,rules:SlidersHorizontal,"final-review":ClipboardCheck})[key as Step];return <Icon aria-hidden="true"/>;})() : label}
                </button>
              ))}
            </div>
          </section>

          <section data-builder-question="true" data-plan-step={step} key={step} className="rounded-[36px] border border-white/10 bg-white/[0.05] p-6 shadow-2xl">
            {(step === "choose-plan"||step === "select-program") && <div className="space-y-3">            <div className={`${modalStyles.planIdentityRow} ${modalStyles.firstQuestionIdentity}`}><div className={modalStyles.linkedGoalTimelineRow}><TrainingPlanGoalSelector goals={readGoals().goalBank || []} activeGoalId={readGoals().activeGoalId} value={plan.linkedGoalId} onChange={id=>{setCompletedSteps([]);setReviewProgram(null);const goal=readGoals().goalBank?.find(entry=>entry.id===id);setPlan(current=>({...current,linkedGoalId:id,weeklyWorkoutSchedule:"",workoutChanges:"",customProgram:"",catalogProgramId:"",catalogProgramVersion:"",sessionExercises:"",...(goal?.snapshot?.planDirections?.[0]?{goal:goal.snapshot.planDirections[0]}:{})}));setSaved(false);}}/>{plan.linkedGoalId && validLinkedGoalDays !== undefined && linkedGoalStart && linkedGoalEnd && <span className={modalStyles.linkedGoalTimeline}><span className={modalStyles.goalTimelineLabel}>Goal timeline</span><strong>{formatGoalDate(linkedGoalStart)} – {formatGoalDate(linkedGoalEnd)}</strong><small>{validLinkedGoalDays} days · ≈{Number((validLinkedGoalDays/7).toFixed(1))} weeks</small></span>}</div></div>            <section aria-label="Programs matching your goals"><SharedProgramCatalog nutritionTargets={linkedBankGoal?.snapshot} dietaryRestrictions={programType==="Nutrition"?parseDietaryRestrictions(plan.dietaryRestrictions):[]} onCatalogLoaded={setAvailablePrograms} key={step} onCategoriesContinue={step==="choose-plan"?filters=>{setCatalogCategories(filters);setCompletedSteps(current=>current.includes("choose-plan")?current:[...current,"choose-plan"]);setStep("structure");}:undefined} onBackToCategories={()=>setStep("choose-plan")} structureFilters={{...structureFilters,weeks:plan.programWeeks,difficulty:plan.programDifficulty}} preferredWeeklySessions={programType!=="Nutrition"&&plan.linkedGoalId ? Number(readGoals().goalBank?.find(entry=>entry.id===plan.linkedGoalId)?.snapshot?.targetWeeklySessions) || undefined : undefined} priorityAreas={plan.linkedGoalId ? (()=>{const snapshot=readGoals().goalBank?.find(entry=>entry.id===plan.linkedGoalId)?.snapshot;return activePriorityAreas(snapshot||{});})() : []} programType={programType} startInResults={step==="select-program"} initialCategories={catalogCategories} onReview={program=>{setReviewProgram(program);setPlan(current=>({...current,weeklyWorkoutSchedule:"",locationSchedule:"",workoutChanges:"",customProgram:"",catalogProgramId:program.id,catalogProgramVersion:String(program.version),exerciseChoices:current.catalogProgramId===program.id?current.exerciseChoices:"",sessionExercises:current.catalogProgramId===program.id?current.sessionExercises:"",planName:program.title,weeklyTarget:`${Math.max(1,Math.min(7,program.sessionsPerWeek))} workouts`}));setCompletedSteps(current=>program.id===plan.catalogProgramId&&String(program.version)===plan.catalogProgramVersion?[...new Set([...current,"choose-plan","structure","preferences","select-program"] as Step[])]:["choose-plan","structure","preferences","select-program"]);setStep("review-plan");setSaved(false);}} targetDays={validLinkedGoalDays} directions={plan.linkedGoalId ? readGoals().goalBank?.find(entry=>entry.id===plan.linkedGoalId)?.snapshot?.planDirections || [] : []} onFiltersChange={filters=>{setCatalogCategories(filters);if(!plan.linkedGoalId)setPlan(current=>({...current,planPreset:filters[0] || "",goal:filters[0] && choices.goal.includes(filters[0] as typeof choices.goal[number]) ? filters[0] : current.goal}));}} onChoose={program=>{setPlan(current=>({...current,weeklyWorkoutSchedule:"",locationSchedule:"",workoutChanges:"",customProgram:"",catalogProgramId:program.id,catalogProgramVersion:String(program.version),exerciseChoices:current.catalogProgramId===program.id?current.exerciseChoices:"",sessionExercises:current.catalogProgramId===program.id?current.sessionExercises:"",planName:program.title,weeklyTarget:`${Math.max(1,Math.min(7,program.sessionsPerWeek))} workouts`}));setSaved(false);}}/></section>
            </div>}
            {(step==="review-plan"||step==="final-review")&&loadWarnings.length>0&&
              <details className="max-h-28 overflow-y-auto text-center text-xs text-amber-200">
                <summary className="cursor-pointer">Review {loadWarnings.length} {loadWarnings.length===1?"exercise":"exercises"} that may load a pain area</summary>
                <p>First occurrence of each movement. Swap or remove exercises that aggravate symptoms.</p>
                {loadWarnings.map(message=><p key={message}>{message}</p>)}
              </details>}
            {step === "review-plan"&&minimumIssue&&<p role="status" className="text-center text-xs text-amber-200">{minimumIssue}</p>}
            {step === "review-plan" && <ProgramWorkoutReview nutritionTargets={linkedBankGoal?.snapshot} dailyCalories={Number(linkedBankGoal?.snapshot?.targetCalories)||undefined} planStartDate={linkedGoalStart||weekStart} onRename={customProgram?name=>{setPlan(current=>({...current,planName:name,customProgram:JSON.stringify({...customProgram,title:name})}));setSaved(false);}:undefined} hasProgramChanges={Boolean(parseWorkoutChanges(plan.workoutChanges).removed.length||parseWorkoutChanges(plan.workoutChanges).added.length||parseWorkoutChanges(plan.workoutChanges).weekLayout||parseWorkoutChanges(plan.workoutChanges).location||Object.keys(parseSessionExercises(plan.sessionExercises)).length||Object.keys(parseProgramExerciseChoices(plan.exerciseChoices)).length)} onResetProgram={()=>{setPlan(current=>({...current,workoutChanges:"",sessionExercises:"",exerciseChoices:"",weeklyWorkoutSchedule:"",locationSchedule:"",weeklyTarget:`${baseLoadedProgram?.sessionsPerWeek||1} workouts`}));setCompletedSteps(current=>current.filter(step=>step!=="execution"&&step!=="rules"&&step!=="final-review"));setSaved(false);}} onProgramChange={program=>{if(!baseLoadedProgram)return;setPlan(current=>({...current,workoutChanges:JSON.stringify(workoutChangesBetween(baseLoadedProgram,program)),weeklyTarget:`${program.sessionsPerWeek} workouts`}));const sessions=program.activities.filter(activity=>activity.kind==="workout"&&activity.week===1).sort((a,b)=>a.day-b.day);setTrainingDays([...sessions.map(activity=>({day:dayNames[activity.day-1],title:activity.title,focus:plan.primaryFocus,notes:""})),...dayNames.filter(day=>!sessions.some(activity=>dayNames[activity.day-1]===day)).map(day=>({day,title:"",focus:plan.primaryFocus,notes:""}))]);setSaved(false);}} onProceed={embedded?()=>visitStep("execution"):undefined} proceedDisabled={!currentStepReady} sessionExercises={parseSessionExercises(plan.sessionExercises)} onSessionExercises={(id,edit)=>{setPlan(current=>{const edits=parseSessionExercises(current.sessionExercises);if(!edit.removed.length&&!edit.added.length&&!edit.order?.length&&!Object.keys(edit.details||{}).length)delete edits[id];else edits[id]=edit;return {...current,sessionExercises:JSON.stringify(edits)};});setSaved(false);}} exerciseChoices={parseProgramExerciseChoices(plan.exerciseChoices)} onExerciseChoice={(name,choice)=>{setPlan(current=>{const choices=parseProgramExerciseChoices(current.exerciseChoices);if(choice)choices[name]=choice;else delete choices[name];return {...current,exerciseChoices:JSON.stringify(choices)};});setSaved(false);}} onBack={()=>setStep("select-program")} key={customProgram?.id||plan.catalogProgramId} initialProgram={loadedProgram} programId={customProgram?.id||plan.catalogProgramId} version={customProgram?.version||Number(plan.catalogProgramVersion)} onLoad={setReviewProgram}/>}


            {step === "structure"&&programType!=="Nutrition" && <div className={modalStyles.structureChoices}>
              <div className={modalStyles.structureRecommendation}><small className={modalStyles.recommendationGoalName}>{linkedBankGoal?.title || recommendationGoal?.planDirections?.join(" + ") || selectedDirection}</small><strong><Sparkles aria-hidden="true"/>Goal-based recommendation</strong><span>{programType==="Strength"?`${splitLabel(structureRecommendation.split)} · `:""}{structureRecommendation.sessions} days per week</span><small>Preferences rank programs without hiding other options. Choose {programType==="Strength"?"your split and ":""}days below.</small></div>
              {programType==="Strength"&&<section>
              <TrainingSplitOrbit choices={choices.split} value={splitLabel(plan.split||"Any split")} recommended={splitLabel(structureRecommendation.split)} counts={choices.split.map(splitProgramCount)} colors={splitColors} onInfo={setSplitInfo} onChange={next=>{update("split",next);setStructureFilters(current=>({...current,split:!next||next==="Any split"?"all":next==="Full Body"?"Full body":next==="Mixed Split"?"Mixed split":next}));}}><div className={modalStyles.structureFilterContext}>{Boolean(catalogCategories?.length)&&<p className={modalStyles.structureProgramReference}><span>Chosen categories:</span> <strong>{catalogCategories!.join(" · ")}</strong></p>}{Boolean(plan.catalogProgramId&&plan.planName)&&<p className={modalStyles.structureProgramReference}><span>Program:</span> {plan.planName}</p>}</div></TrainingSplitOrbit></section>}
              <section><TrainingDaysOrbit choices={choices.weeklyTarget} value={plan.weeklyTarget} recommended={structureRecommendation.sessions} counts={choices.weeklyTarget.map((value,index)=>dayProgramCount(value==='Any'?undefined:index+1))} onChange={next=>{update("weeklyTarget",next);const index=choices.weeklyTarget.indexOf(next);setStructureFilters(current=>({...current,frequency:next&&next!=="Any"?String(index+1):"all"}));}}/></section>
              <div className={modalStyles.programPathChoices}>
              <div className={modalStyles.browseStructureGroup}><button type="button" className={modalStyles.browseStructureMatches} disabled={!currentStepReady} onClick={()=>visitStep("preferences")}>Continue<ChevronRight aria-hidden="true"/></button><small aria-live="polite">{availableProgramCount===undefined?"(Loading matching programs…)":`(${availableProgramCount} ${availableProgramCount===1?"program":"programs"} available)`}</small></div></div>

            </div>}

            {step==='structure'&&programType==='Nutrition'&&<div className={modalStyles.dietaryStep}><h3>Dietary restrictions</h3><p>Select all that apply. If none apply, continue.</p>
              <div className={modalStyles.dietaryChoices}>
                {dietaryRestrictionChoices.map((option,index)=>{
                  const {Icon,color}=dietaryRestrictionVisuals[index];
                  const selected=parseDietaryRestrictions(plan.dietaryRestrictions);
                  const active=selected.includes(option);
                  return <button type="button" key={option} style={{'--diet-color':color} as CSSProperties}
                    aria-pressed={active} onClick={()=>update('dietaryRestrictions',JSON.stringify(active?selected.filter(value=>value!==option):[...selected,option]))}>
                    <Icon aria-hidden="true"/>
                    <span>{option}</span>
                    <small>({dietaryProgramCount(option)??"…"} programs)</small>
                  </button>;
                })}
              </div>
              <button type="button" className={modalStyles.browseStructureMatches} disabled={!currentStepReady} onClick={()=>visitStep('preferences')}>{parseDietaryRestrictions(plan.dietaryRestrictions).length?'Continue':'None apply — Continue'}<ChevronRight/></button></div>}
            {step === "preferences" && <div className={modalStyles.durationStep}><ProgramDurationFilters weeks={plan.programWeeks} difficulty={plan.programDifficulty} recommendation={preferenceRecommendation} goal={linkedBankGoal?.title||recommendationGoal?.planDirections?.join(" + ")||selectedDirection} onWeeks={value=>update("programWeeks",value)} onDifficulty={value=>update("programDifficulty",value||"any")}/><div className={modalStyles.programPathChoices}><div className={modalStyles.browseStructureGroup}><button type="button" className={modalStyles.browseStructureMatches} disabled={!currentStepReady} onClick={()=>visitStep("select-program")}>Browse available programs<ChevronRight aria-hidden="true"/></button><small aria-live="polite">({availableProgramCount??"…"} programs available)</small></div><span className={modalStyles.programPathOr}>or</span><button type="button" className={modalStyles.buildCustomProgram} disabled={!catalogCategories?.length} onClick={()=>{const program=createCustomProgram(`custom-${crypto.randomUUID()}`,splitLabel(plan.split),programType==="Nutrition"?7:weeklyWorkoutCount||structureRecommendation.sessions,plan.goal,catalogCategories?.[0]||programType);setReviewProgram(program);setTrainingDays([...program.activities.map(activity=>({day:dayNames[activity.day-1],title:activity.title,focus:plan.primaryFocus,notes:""})),...dayNames.filter(day=>!program.activities.some(activity=>dayNames[activity.day-1]===day)).map(day=>({day,title:"",focus:plan.primaryFocus,notes:""}))]);setPlan(current=>({...current,weeklyTarget:`${program.sessionsPerWeek} workouts`,weeklyWorkoutSchedule:"",locationSchedule:"",workoutChanges:"",customProgram:JSON.stringify(program),catalogProgramId:"",catalogProgramVersion:"",exerciseChoices:"",sessionExercises:"",planName:program.title}));setCompletedSteps(["choose-plan","structure","preferences","select-program"]);setStep("review-plan");setSaved(false);}}><Plus aria-hidden="true"/><span>Build your own program</span></button></div></div>}

            {step === "execution" && programType==="Nutrition" && loadedProgram && <NutritionHydrationStep program={loadedProgram} recommendation={Number(linkedBankGoal?.snapshot?.waterGoal)||64} fromGoal={Boolean(Number(linkedBankGoal?.snapshot?.waterGoal))} onChange={program=>{if(!baseLoadedProgram)return;setPlan(current=>({...current,workoutChanges:JSON.stringify(workoutChangesBetween(baseLoadedProgram,program))}));setSaved(false);}} onProceed={()=>visitStep("final-review")} ready={currentStepReady}/>}
            {step === "execution" && programType!=="Nutrition" && loadedProgram && <ProgramWeekScheduler savedPlanId={savedId} weekStart={weekStart} exerciseChoices={parseProgramExerciseChoices(plan.exerciseChoices)} sessionExercises={parseSessionExercises(plan.sessionExercises)} onProceed={()=>visitStep(visiblePlanStep("rules",planBuilderSteps))} program={loadedProgram} profile={readSoundFitnessProfileRecord() as Record<string,unknown>} schedule={parseWeeklyWorkoutSchedule(plan.weeklyWorkoutSchedule)} defaultMinutes={Number(linkedBankGoal?.snapshot?.sessionMinutes)||45} onChange={slots=>{const letters=workoutVariations(loadedProgram);setPlan(current=>({...current,weeklyWorkoutSchedule:JSON.stringify(slots),locationSchedule:JSON.stringify(slots.map(slot=>({day:slot.day,time:slot.time,location:slot.location,durationMinutes:slot.durationMinutes,kind:current.primaryFocus})))}));setTrainingDays([...slots.map(slot=>({day:slot.day,title:`Workout ${letters[slot.workoutId]} · ${loadedProgram.activities.find(a=>a.id===slot.workoutId)?.title||""}`,focus:plan.primaryFocus,notes:""})),...dayNames.filter(day=>!slots.some(slot=>slot.day===day)).map(day=>({day,title:"",focus:plan.primaryFocus,notes:""}))]);setSaved(false);}}/>}

            {step === "final-review" && isNutrition && (loadedProgram ?
              <NutritionFinalReview program={loadedProgram} title={plan.planName.trim()} goal={linkedBankGoal?.title}
                restrictions={parseDietaryRestrictions(plan.dietaryRestrictions)} notes={plan.notes} onNotes={value=>update("notes",value)}
                edit={visitStep} onSave={savePlan} disabled={!canSaveTrainingPlan} saving={isSaving} saved={saved}
                issue={error||goalsIssue||planRecovery.issue||(!hydrationReady?"Choose your daily hydration amount before saving.":null)}/>
              : <button type="button" onClick={()=>visitStep("review-plan")}>Review your meal plan</button>)}
            {step === "rules" && !isNutrition && <div className={modalStyles.rulesStep}><header className={modalStyles.rulesPlanTitle}>{isRecovery?<StretchHorizontal aria-hidden="true"/>:<Dumbbell aria-hidden="true"/>}<h2>{plan.planName.trim()||loadedProgram?.title||"Your training plan"}</h2></header>{ruleRecommendation&&<p className={modalStyles.programRulesRecommendation}><Sparkles aria-hidden="true"/><span>Recommended for <b>{loadedProgram?.title}</b> · {ruleRecommendation.reason}</span></p>}<section><div className={modalStyles.rulesSectionHeading}><h3 className={modalStyles.rulesSectionTitle}>Progression style</h3><PlanRuleInfo title="Progression style" description={isRecovery?recoveryOptions?.length===1?progressionExplanations.Maintain:"Choose longer holds, more repetitions, or a steady routine. Change one thing at a time.":"Choose whether your plan should prioritize repetitions, weight, both in sequence, or coach-directed changes."} status={ruleStatus}/></div><div className={modalStyles.rulesIconCards} role="group" aria-label="Progression style" style={{gridTemplateColumns:`repeat(${progressionOptions.length}, minmax(0, 1fr))`}}>
                {progressionOptions.map((value,index)=>{
                  const Icon=value==="Add Hold Time"?Timer:value==="Add Reps"?Repeat2:value==="Maintain"?Scale:[Repeat2,Dumbbell,TrendingUp,UserRound][index];
                  return <div className={modalStyles.rulesCard} style={{"--rule-color":["#38bdf8","#fbbf24","#c084fc","#34d399"][index]} as CSSProperties} key={value}><button type="button" disabled={value==="Coach Controlled"} title={value==="Coach Controlled"?"Paid coaching credits required · not available yet":undefined} aria-pressed={value!=="Coach Controlled"&&plan.progression===value} onClick={()=>update("progression",!isRecovery&&plan.progression===value?"":value)}><>{value==="Double Progression"?<span className={modalStyles.progressionDualIcons}><Repeat2 aria-hidden="true"/><Plus className={modalStyles.progressionSeparator} aria-hidden="true"/><Dumbbell aria-hidden="true"/></span>:<Icon aria-hidden="true"/>}</><span>{value}{ruleRecommendation?.progression===value&&<small className={modalStyles.ruleRecommended}>Recommended</small>}</span></button><PlanRuleInfo title={value} description={progressionExplanations[value]} status={ruleStatus}/></div>;})}</div>
              {isRecovery&&progressionOptions.includes(plan.progression)&&<p className={modalStyles.recoveryProgression}>{progressionExplanations[plan.progression]}</p>}
            </section>
            {!isRecovery&&<section><div className={`${modalStyles.rulesSectionHeading} ${modalStyles.guardrailHeading}`}><h3 className={modalStyles.rulesSectionTitle}>Guardrail reminders</h3><PlanRuleInfo title="Guardrail reminders" description="Optional reminders for how you want to approach your workouts. These cards add instructions rather than automatically changing exercise selection, loads, sets or range of motion." status={guardrailStatus}/></div><div className={modalStyles.rulesIconCards} role="group" aria-label="Plan guardrail reminders">{visibleGuardrails.map((option,index)=>{const Icon=[ShieldCheck,StretchHorizontal,HeartHandshake,X][index],selected=parsePlanGuardrails(plan.planGuardrails);return <div className={modalStyles.rulesCard} style={{"--rule-color":["#60a5fa","#2dd4bf","#fb7185","#a78bfa"][index]} as CSSProperties} key={option.id}><button type="button" aria-pressed={selected.includes(option.id)} title={option.description} onClick={()=>update("planGuardrails",JSON.stringify(option.id==="none"?selected.includes("none")?[]:["none"]:selected.includes(option.id)?selected.filter(id=>id!==option.id):[...selected.filter(id=>id!=="none"&&id!=="recovery"),option.id]))}><Icon aria-hidden="true"/><span>{option.label}{ruleRecommendation?.guardrails.includes(option.id)&&<small className={modalStyles.ruleRecommended}>Recommended</small>}</span></button><PlanRuleInfo title={option.label} description={guardrailExplanations[option.id]} status={guardrailStatus}/></div>;})}</div></section>}
              <button type="button" className={modalStyles.saveTrainingPlan} disabled={!currentStepReady} onClick={()=>visitStep("final-review")}>Review plan <ChevronRight aria-hidden="true"/></button>
            </div>}
            {step === "final-review" && !isNutrition && (loadedProgram ?
              <TrainingFinalReview program={loadedProgram} title={plan.planName.trim()} goal={linkedBankGoal?.title}
                schedule={parseWeeklyWorkoutSchedule(plan.weeklyWorkoutSchedule)} weekStart={weekStart}
                profile={readSoundFitnessProfileRecord() as Record<string,unknown>} edits={parseSessionExercises(plan.sessionExercises)}
                choices={parseProgramExerciseChoices(plan.exerciseChoices)} progression={progression} canEditRules={planBuilderSteps.includes("rules")}
                reminders={isRecovery?undefined:parsePlanGuardrails(plan.planGuardrails)} notes={plan.notes} onNotes={value=>update("notes",value)}
                edit={visitStep} onSave={savePlan} disabled={!canSaveTrainingPlan} saving={isSaving} saved={saved}
                issue={error||goalsIssue||planRecovery.issue||(!finalRulesReady?"Review your progression rules.":!isSaving&&!canSaveTrainingPlan?"Complete your weekly schedule before confirming.":null)}/>
              : <button type="button" onClick={()=>visitStep("review-plan")}>Review your workouts</button>)}

          </section>
        </div>

        <aside className="space-y-5 lg:sticky lg:top-24 lg:h-fit">
          <section className="rounded-[34px] border border-emerald-300/20 bg-emerald-400/10 p-5 shadow-2xl">
            <p className="text-[11px] font-black uppercase tracking-[0.24em] text-emerald-300">
              Plan Preview
            </p>

            <h2 className="mt-3 text-2xl font-black">{plan.planName}</h2>

            {isNutrition ? <p className="mt-5">Review your meals and hydration on the final step to save your nutrition plan.</p> : <>
            <div className="mt-5 space-y-3">
              {[
                ["Goal", plan.goal],
                ["Phase", plan.phase],
                ["Split", plan.split],
                ["Target", plan.weeklyTarget],
                ["Focus", plan.primaryFocus],
                ["Progression", plan.progression],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="rounded-2xl border border-white/10 bg-slate-950/55 p-3"
                >
                  <p className="text-xs text-slate-500">{label}</p>
                  <p className="mt-1 text-sm font-bold text-white">{value}</p>
                </div>
              ))}
            </div>

            <div className="mt-5 rounded-2xl border border-white/10 bg-slate-950/55 p-4">
              <p className="text-xs font-black uppercase text-cyan-300">
                Training Week
              </p>

              <div className="mt-3 space-y-3 text-sm text-slate-300">
                {visibleTrainingDays.map((day, index) => (
                  <div key={index}>
                    <p className="font-bold text-white">
                      {day.day}: {day.title}
                    </p>
                    <p className="text-xs text-slate-500">{day.focus}</p>
                  </div>
                ))}
              </div>
            </div>

            <button
              type="button"
              disabled={loadedProgram ? !canVisitStep("final-review")||step==="final-review" : Boolean(goalsIssue||planRecovery.issue||isSaving)}
              aria-describedby={goalsIssue ? "plan-goals-issue" : undefined}
              onClick={loadedProgram?()=>visitStep("final-review"):savePlan}
              className="mt-5 w-full rounded-2xl bg-emerald-400 px-5 py-3 text-sm font-black text-slate-950 hover:bg-emerald-300"
            >
              {loadedProgram?"Final review":"Save Plan"}
            </button></>}

            <button type="button" onClick={exportDraft} className="mt-3 w-full rounded-2xl border border-white/20 px-5 py-3 text-sm font-bold text-cyan-200">Export open draft</button>
            <label className="mt-3 block text-sm text-cyan-200">Import plan draft JSON
              <input type="file" accept=".json,application/json" className="mt-2 block w-full text-xs" onChange={event => { const file = event.target.files?.[0]; event.target.value = ""; if (file) void previewDraftFile(file); }} />
            </label>
            {importPreview && <section aria-label="Plan draft import preview" className="mt-3 space-y-2 rounded-2xl border border-cyan-300/30 p-3 text-sm">
              <p className="font-bold">{importPreview.form.plan.planName || "Untitled draft"}</p>
              <p>Goal: {importPreview.form.plan.goal || "Not set"} · Week: {importPreview.form.weekStartDate || "Not set"} · Target: {importPreview.form.plan.weeklyTarget || "Not set"}</p>
              <p>{importPreview.form.trainingDays.length} day slot(s). This replaces your open form as a new plan. Export your open draft first if you want to keep those edits. Saved plans and your kept draft remain unchanged.</p>
              <p>Review current Goals and schedule after loading. Saved plan identity and automatic workout matching are not imported.</p>
              <details className="max-h-72 overflow-y-auto rounded-lg border border-white/10 p-2">
                <summary className="cursor-pointer text-cyan-200">Review imported choices and notes</summary>
                <dl className="mt-2 space-y-2 break-words text-slate-300">
                  {Object.entries(importPreview.form.plan).map(([key, value]) => <div key={key}><dt className="font-bold">{({ planName: "Plan name", createdBy: "Created by", goal: "Goal", phase: "Phase", split: "Split", weeklyTarget: "Weekly target", primaryFocus: "Primary focus", secondaryFocus: "Secondary focus", progression: "Progression", notes: "Notes" } as Record<string, string>)[key]}</dt><dd className="whitespace-pre-wrap">{value || "Not set"}</dd></div>)}
                </dl>
                <ol className="mt-3 space-y-2 break-words text-slate-300">
                  {importPreview.form.trainingDays.map((day, index) => <li key={index}><p className="font-bold">{index + 1}. {day.day || "Day not set"}: {day.title || "Untitled workout"}</p><p>{day.focus || "Focus not set"}</p><p className="whitespace-pre-wrap">{day.notes || "No day notes"}</p></li>)}
                </ol>
              </details>
              <div className="flex gap-3 text-cyan-200">
                <button type="button" onClick={applyImportedDraft} className="font-bold underline">Replace open form with imported draft</button>
                <button type="button" onClick={() => { setImportPreview(null); importRequestRef.current += 1; setDraftExportStatus("Import cancelled. Your open form is preserved."); }} className="underline">Cancel import</button>
              </div>
            </section>}
            <button type="button" onClick={() => handleSavedDraft("keep")} className="mt-3 w-full rounded-2xl border border-white/20 px-5 py-3 text-sm font-bold text-cyan-200">Keep draft for later</button>
            <button type="button" aria-pressed={autosaveEnabled} onClick={toggleDraftAutosave} className="mt-3 w-full rounded-2xl border border-white/20 px-5 py-3 text-sm font-bold text-cyan-200">{autosaveEnabled ? "Pause draft autosave" : "Keep current draft & enable autosave"}</button>
            <p className="mt-2 text-xs text-slate-400">Enabling keeps your open form, then saves edits after a short pause. The previous kept draft is archived in your account planning backup before its first replacement in this editor. Save Plan remains separate. Import, restore, discard and Save Plan pause autosave.</p>
            <p role="status" className="mt-2 text-sm text-cyan-200">{autosaveEnabled && draftFormJson !== lastAutosavedForm ? "Draft edits pending autosave. Keep draft now or export before leaving if this status persists." : autosaveStatus}{autosaveEnabled ? " Autosave is on." : ""}</p>
            <details className="mt-3 rounded-2xl border border-white/10 p-3 text-sm">
              <summary className="cursor-pointer font-bold text-cyan-200">Archived plan drafts</summary>
              <p className="mt-2 text-slate-400">Review an archive through the import preview before loading it as a new plan, or export its exact original for recovery. Archives stay in this account.</p>
              {archivedDrafts.length ? <ul className="mt-3 max-h-80 space-y-3 overflow-y-auto">
                {archivedDrafts.map(archive => <li key={archive.editor.key} className="border-t border-white/10 pt-3">
                  <p className="font-bold">{archive.title}</p>
                  <p className="text-xs text-slate-400">{archive.archivedAt || "Archive date unavailable"}</p>
                  <div className="mt-2 flex flex-wrap gap-3 text-cyan-200">
                    <button type="button" onClick={() => handleArchivedDraft(archive.editor, "export")} className="underline">Export exact archive</button>
                    <button type="button" disabled={!archive.canReview} onClick={() => handleArchivedDraft(archive.editor, "review")} className="underline disabled:opacity-50">Review archived draft</button>
                  </div>
                </li>)}
              </ul> : <p className="mt-2 text-slate-400">No archived plan drafts in this account.</p>}
            </details>
            {planDraftPresent() && <div className="mt-3 flex flex-wrap gap-3 text-sm text-cyan-200">
              <button type="button" onClick={() => handleSavedDraft("restore")} className="underline">Restore saved draft</button>
              <button type="button" onClick={() => handleSavedDraft("export")} className="underline">Export saved draft</button>
              <button type="button" onClick={() => { pauseDraftAutosave(); setConfirmDiscardDraft(true); }} className="underline">Discard saved draft</button>
            </div>}
            {planDraftPresent() && confirmDiscardDraft && <div className="mt-3 rounded-2xl border border-amber-300/30 p-3 text-sm text-amber-200">
              <p>Discard the saved draft? Export it first if you want a copy. This cannot be undone; your open form and saved plans stay unchanged.</p>
              <div className="mt-2 flex gap-3">
                <button type="button" onClick={() => handleSavedDraft("discard")} className="font-bold underline">Confirm discard saved draft</button>
                <button type="button" onClick={() => setConfirmDiscardDraft(false)} className="underline">Cancel</button>
              </div>
            </div>}
            <p className="mt-2 text-xs text-slate-400">One saved draft per account. Keep draft replaces that draft only; it does not save or activate a plan. Restoration replaces the open form when its planning context is still current.</p>
            <p className="mt-2 text-xs text-slate-400">Before reloading after a conflict, export your unsaved choices and notes for review.</p>
            {draftExportStatus && <p role="status" className="mt-2 text-sm text-cyan-200">{draftExportStatus}</p>}
            {goalsIssue && <p id="plan-goals-issue" role="status" className="mt-3 text-amber-200">{goalsIssue} <Link className="underline" href={ROUTES.dashboard.goals}>Review Goals</Link></p>}
            {error && <p role="alert" className="mt-3 text-rose-300">{error}</p>}
            {saved && <Link className="mt-3 block text-cyan-200" href={ROUTES.dashboard.plan}>Open saved plan</Link>}
            {saved && (
              <p className="mt-3 rounded-2xl border border-emerald-300/20 bg-emerald-400/10 px-4 py-3 text-sm font-bold text-emerald-300">
                Plan saved locally. Cloud sync status appears above.
              </p>
            )}
            {!isNutrition && saved && saveSummary && <div role="status" className="mt-3 space-y-2 rounded-2xl border border-white/10 p-4 text-sm text-slate-300">
              <p>Saved week: {saveSummary.scheduledSessions} scheduled session{saveSummary.scheduledSessions === 1 ? "" : "s"} across {saveSummary.trainingDaysWithWorkouts} training day{saveSummary.trainingDaysWithWorkouts === 1 ? "" : "s"}. {saveSummary.addedAssignments} suggested workout{saveSummary.addedAssignments === 1 ? " was" : "s were"} added.</p>
              {saveSummary.retainedDays.length > 0 && <>
                <p className="text-amber-200">Existing workouts were kept on days outside your selected schedule:</p>
                <ul className="list-disc space-y-1 pl-5">{saveSummary.retainedDays.map(day => <li key={day.id}>{day.day}: {day.sessions} session{day.sessions === 1 ? "" : "s"} retained</li>)}</ul>
                <p>Changing the weekly target does not remove saved workouts. <Link className="underline" href={ROUTES.dashboard.plan}>Review the actual schedule in My Plan</Link> to move or remove eligible workouts.</p>
              </>}
              {saveSummary.unfilledDays.length > 0 && <>
                <p className="text-amber-200">{saveSummary.unfilledDays.length} training day{saveSummary.unfilledDays.length === 1 ? " still needs" : "s still need"} a workout:</p>
                <ul className="list-disc space-y-1 pl-5">{saveSummary.unfilledDays.map(day => <li key={day.id}>{day.day}: {day.focus || "Choose a focus"}{day.reason && <span className="block text-slate-400">{day.reason}</span>}</li>)}</ul>
                <p>{assignMatches ? "No eligible reviewed workout matched both the exercise focus and equipment for these days. " : ""}Open My Plan to choose saved workouts and review workload before training.</p>
              </>}
            </div>}

            <Link
              href="/dashboard/training-plans"
              className="mt-3 block text-center text-sm font-bold text-cyan-300 hover:text-cyan-200"
            >
              ← Back to My Plan
            </Link>
          </section>
        </aside>
      </section>
    </main>
  );
}
