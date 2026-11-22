import type {GoalId} from "./goals";
export type GoalWeeklyTimePlan={totalMinutes:string;strengthMinutes:string;goals:Partial<Record<GoalId,string>>};
const strengthDirections=new Set(["Build Muscle","Strength","Lose Fat","Maintain","General Health","Performance"]);
const supported=["Build Muscle","Lose Fat","Maintain","Strength","General Health","Mobility","Conditioning","Recovery","Performance"];
export const needsSeparateStrength=(directions:readonly string[])=>!directions.some(direction=>strengthDirections.has(direction));
export function weeklyTimeRecommendation(total:number,directions:readonly GoalId[]):GoalWeeklyTimePlan {
 const plan:GoalWeeklyTimePlan={totalMinutes:String(total),strengthMinutes:"0",goals:{}};
 if(!Number.isInteger(total)||total<15||total>2100||!directions.length)return plan;
 const foundation=Math.min(120,total-(needsSeparateStrength(directions)?directions.length:1)*5,Math.round(total/10)*5);
 const strength= directions.map((direction,index)=>strengthDirections.has(direction)?index:-1).filter(index=>index>=0);
 if(!strength.length)plan.strengthMinutes=String(foundation);
 const available=total-Number(plan.strengthMinutes);
 if(directions.length===1)plan.goals[directions[0]]=String(available);
 else if(directions.includes("Strength")){const other=directions.find(direction=>direction!=="Strength")!;plan.goals.Strength=String(foundation);plan.goals[other]=String(total-foundation);}
 else if(strength.length===1){const index=strength[0];plan.goals[directions[index]]=String(foundation);plan.goals[directions[1-index]]=String(total-foundation);}
 else {const first=Math.max(5,Math.min(available-5,Math.round(available*.6/5)*5));plan.goals[directions[0]]=String(first);plan.goals[directions[1]]=String(available-first);}
 return plan;
}
export function weeklyTimeIssue(value:unknown,directions:readonly string[]):string|null {
 if(!value||typeof value!=="object"||Array.isArray(value))return "Set your total weekly fitness time and split it between your goals.";
 const plan=value as GoalWeeklyTimePlan;
 const minute=(n:unknown)=>typeof n==="string"&&/^\d+$/.test(n)&&Number(n)<=2100;
 if(!minute(plan.totalMinutes)||Number(plan.totalMinutes)<15)return "Choose 15–2,100 total fitness minutes per week.";
 if(!minute(plan.strengthMinutes))return "Set the minutes reserved for the strength foundation.";
 if(!plan.goals||typeof plan.goals!=="object"||Array.isArray(plan.goals)||Object.entries(plan.goals).some(([key,n])=>!supported.includes(key)||!minute(n)))return "Review your goal time allocations.";
 if(!directions.length||directions.some(direction=>!minute(plan.goals[direction as GoalId])||Number(plan.goals[direction as GoalId])<=0))return "Reserve some weekly time for each selected goal.";
 if(!needsSeparateStrength(directions)&&Number(plan.strengthMinutes)!==0)return "Include strength time within your strength-related goal instead of counting it twice.";
 const allocated=Number(plan.strengthMinutes)+directions.reduce((sum,direction)=>sum+Number(plan.goals[direction as GoalId]),0);
 return allocated!==Number(plan.totalMinutes)?`${allocated} of ${plan.totalMinutes} minutes allocated. Match your total weekly commitment.`:null;
}
export function fitnessSessionSuggestion(total:number,preferredSessions:number){
 const sessions=Math.max(1,Math.min(7,preferredSessions||3,Math.floor(total/5)));
 return {sessions,minutes:Math.min(150,Math.max(5,Math.floor(total/sessions/5)*5))};
}
export function weeklyScheduleBudgetIssue(goal:{weeklyTimePlan?:GoalWeeklyTimePlan;targetWeeklySessions?:string;sessionMinutes?:string}):string|null {
 const total=Number(goal.weeklyTimePlan?.totalMinutes),scheduled=Number(goal.targetWeeklySessions)*Number(goal.sessionMinutes);
 return total>0&&scheduled>total?`Your session schedule uses ${scheduled} min/week, above your ${total}-minute fitness budget.`:null;
}
export function applyWeeklyTimePlan<T extends {targetWeeklySessions?:string;sessionMinutes?:string;trainingScheduleSource?:string;weeklyTimePlan?:GoalWeeklyTimePlan}>(goal:T,plan:GoalWeeklyTimePlan):T {
 if(plan.totalMinutes===goal.weeklyTimePlan?.totalMinutes)return {...goal,weeklyTimePlan:plan};
 const total=Number(plan.totalMinutes);
 if(!Number.isFinite(total)||total<15)return {...goal,weeklyTimePlan:plan};
 const {sessions,minutes}=fitnessSessionSuggestion(total,Number(goal.targetWeeklySessions)||3);
 return {...goal,weeklyTimePlan:plan,targetWeeklySessions:String(sessions),sessionMinutes:String(minutes),trainingScheduleSource:"custom"};
}

/** Keep selected goals complementary within the session-derived weekly budget. */
export function normalizeWeeklyTimeSplit(plan:GoalWeeklyTimePlan,directions:readonly GoalId[]):GoalWeeklyTimePlan {
 const total=Number(plan.totalMinutes),suggested=weeklyTimeRecommendation(total,directions);
 if(!Number.isInteger(total)||total<15||total>2100||!directions.length)return suggested;
 const positive=(value:unknown)=>Number.isFinite(Number(value))?Math.max(0,Number(value)):0;
 const hasAllocation=directions.some(direction=>positive(plan.goals?.[direction])>0);
 const foundation=needsSeparateStrength(directions)?Math.min(total-directions.length*5,Math.round((hasAllocation?positive(plan.strengthMinutes):Number(suggested.strengthMinutes))/5)*5):0;
 const available=total-foundation;
 const goals:GoalWeeklyTimePlan["goals"]={};
 if(directions.length===1)goals[directions[0]]=String(available);
 else {
  const weights=directions.slice(0,2).map(direction=>positive(plan.goals?.[direction]));
  const sum=weights[0]+weights[1];
  const first=Math.max(5,Math.min(available-5,Math.round((sum?available*weights[0]/sum:Number(suggested.goals[directions[0]]))/5)*5));
  goals[directions[0]]=String(first);goals[directions[1]]=String(available-first);
 }
 return {totalMinutes:String(total),strengthMinutes:String(foundation),goals};
}
export function adjustWeeklyTimeSplit(plan:GoalWeeklyTimePlan,directions:readonly GoalId[],direction:GoalId|"foundation",minutes:number):GoalWeeklyTimePlan {
 const current=normalizeWeeklyTimeSplit(plan,directions);
 if(!Number.isFinite(minutes)||!directions.length)return current;
 const total=Number(current.totalMinutes);
 if(!Number.isInteger(total)||total<15||total>2100)return current;
 if(direction==="foundation") {
  if(!needsSeparateStrength(directions))return current;
  const foundation=Math.max(0,Math.min(total-directions.length*5,Math.round(minutes/5)*5));
  return normalizeWeeklyTimeSplit({...current,strengthMinutes:String(foundation)},directions);
 }
 if(!directions.includes(direction)||directions.length===1)return current;
 const available=total-Number(current.strengthMinutes);
 const next=Math.max(5,Math.min(available-5,Math.round(minutes/5)*5));
 const other=directions.find(goal=>goal!==direction)!;
 return {...current,goals:{[direction]:String(next),[other]:String(available-next)}};
}
