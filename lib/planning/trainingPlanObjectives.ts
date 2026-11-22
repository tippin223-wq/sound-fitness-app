import {priorityDistributionSummary,validPriorityDistribution,activePriorityAreas} from "./goalPriorityDistribution";
import {compoundScheduleTargets,goalScheduleMinutes,type ObjectiveScheduleTarget} from "./objectiveScheduleTargets";
import {weeklyTimeIssue} from "./goalWeeklyTime";
import type {GoalState} from "./goals";
import {goalProgramGuidance} from "./goalProgramGuidance";


const gProfileIntensity=(profile:Record<string,unknown>)=>goalProgramGuidance({},profile).preference;
function conciseEmphasis(direction:string,goal:Partial<GoalState>){
 const scope=goal.priorityDistribution&&validPriorityDistribution(goal.priorityDistribution,goal.priorityAreas||[])?priorityDistributionSummary(goal):activePriorityAreas(goal).join(", ")||"Whole body";
 const type=direction==="Mobility"?"mobility practice":direction==="Conditioning"?"conditioning activity choices":direction==="Recovery"?"comfortable movement":direction==="Performance"?"sport / skill practice":"exercise emphasis";
 return `${scope} · ${type}.`;
}

/** A live projection of the linked goal, rather than a second independent goal. */
export function trainingPlanObjectives(goal:Partial<GoalState>,profile:Record<string,unknown>):[string,string][] {
 const g=goalProgramGuidance(goal,profile),directions=goal.planDirections || [];
 if(!directions.length)return [];
 const sessions=Math.max(1,Math.min(7,Number(goal.targetWeeklySessions)||g.sessions));
 const minutes=Math.max(10,Math.min(150,Number(goal.sessionMinutes)||g.minutes));
 const rows:[string,string][]=[["Linked goal",goal.goalTitle?.trim() || directions.join(" + ")],["Weekly commitment",`${sessions} sessions × ${minutes} min · ${sessions*minutes} min / week`]];
 const focused=Boolean(goal.priorityDistribution&&validPriorityDistribution(goal.priorityDistribution,goal.priorityAreas||[])&&goal.priorityDistribution.wholeBody===0);
 const resistance=directions.some(d=>["Build Muscle","Strength","Lose Fat","Maintain","General Health","Performance"].includes(d));
 if(resistance){
  rows.push(["Workout types",focused?`Focused resistance sessions for ${activePriorityAreas(goal).join(", ")}.`:sessions<=3?"Full-body strength sessions.":"Upper / lower strength split."]);
  const cautious=g.concerns || !/intermediate|advanced|experienced/i.test(String(profile.experienceLevel || ""));
  rows.push(["Starting volume",`${cautious?"1–2":"2–3"} sets / exercise · ${directions.includes("Strength")?"3–6 reps on main lifts; 6–12 on accessories.":"6–12 reps."}`]);
  if(directions.includes("Build Muscle"))rows.push(["Muscle-building progression","Build toward 10 sets / muscle / week; start lower as needed."]);
 }
 if(directions.some(d=>["Conditioning","Lose Fat","General Health"].includes(d)))rows.push(["Aerobic objective","Build toward 150 moderate cardio min / week, including outside activity."]);
 if(directions.some(d=>["Mobility","Recovery"].includes(d)))rows.push(["Movement practice","Short mobility sessions in comfortable ranges."]);
 if(directions.includes("Performance"))rows.push(["Specific practice","Sport / skill practice + supporting strength work."]);
 rows.push(["Training emphasis",directions.map(direction=>`${directions.length>1?`${direction}: `:""}${conciseEmphasis(direction,goal)}`).join(" ")]);
 if(g.concerns)rows.push(["Adjustments","Use your saved pain and movement adjustments."]);
 return rows;
}

export type SchedulingObjectiveRow={label:string;value:string;checkLabel:string;target?:ObjectiveScheduleTarget};
export type SchedulingObjectiveSection={title:string;rows:SchedulingObjectiveRow[]};
/** Each direction receives its own explicitly chosen share of the total time budget. */
export function trainingSchedulingObjectiveGroups(goal:Partial<GoalState>,profile:Record<string,unknown>){
 return (goal.planDirections||[]).slice(0,2).map((direction,rank)=>{
  const focused=Boolean(goal.priorityDistribution&&validPriorityDistribution(goal.priorityDistribution,goal.priorityAreas||[])&&goal.priorityDistribution.wholeBody===0);
  const source=trainingPlanObjectives({...goal,planDirections:[direction],primaryGoal:direction,secondaryGoal:""},profile).filter(([label])=>label!=="Linked goal"&&label!=="Progress & review");
  const selectedTimePlan=goal.weeklyTimePlan&&!weeklyTimeIssue(goal.weeklyTimePlan,goal.planDirections||[])?goal.weeklyTimePlan:undefined;
  const sections:SchedulingObjectiveSection[]=[];
  const workoutLabels=["Workout types","Aerobic objective","Movement practice","Specific practice","Training emphasis","Muscle-building progression"];
  const workouts=workoutLabels.flatMap(key=>source.filter(([label])=>label===key));
  for(const [label,value] of source){
   if(workoutLabels.includes(label)){
    if(sections.some(section=>section.title==="Workout types"))continue;
    sections.push({title:"Workout types",rows:workouts.map(([key,text],index)=>({label:index===0?"Recommended":key,value:key==="Muscle-building progression"?`${Number(goal.targetWeeklySets)>0?`${goal.targetWeeklySets} planned working sets / week`:"Weekly sets across your strength sessions"}${focused?" · selected areas only":""}.`:key==="Aerobic objective"?(direction==="Conditioning"&&selectedTimePlan?`${selectedTimePlan.goals[direction]} min conditioning / week.`:"Cardio within this goal’s weekly time."):text,checkLabel:`${direction} · ${key}`,...(["Aerobic objective","Movement practice"].includes(key)?{target:{kind:"minutes" as const,direction,required:goalScheduleMinutes(goal,direction)}}:{})}))});
   }else if(label==="Weekly commitment"){
    const plan=goal.weeklyTimePlan&&!weeklyTimeIssue(goal.weeklyTimePlan,goal.planDirections||[])?goal.weeklyTimePlan:undefined,minutes=plan?.goals[direction];
    const own=minutes!=null?`${minutes} min / week · ${Number((Number(minutes)/Number(plan!.totalMinutes)*100).toFixed(0))}% of total time`:"Set weekly time in Time per Goal.";
    const rows:SchedulingObjectiveRow[]=[{label:"Your time commitment",value:own,checkLabel:`${direction} · Weekly commitment`,target:{kind:"minutes",direction,required:goalScheduleMinutes(goal,direction)}}];
    if(rank===0&&Number(plan?.strengthMinutes)>0)rows.push({label:"Strength foundation",value:`${plan!.strengthMinutes} min / week · included in total`,checkLabel:"Strength foundation · Weekly commitment",target:{kind:"minutes",direction:"Strength foundation",required:Number(plan!.strengthMinutes)}});
    sections.push({title:label,rows});
   }else sections.push({title:label,rows:[{label:"Recommended",value,checkLabel:`${direction} · ${label}`}]});
  }
  const highIntensity=Number(gProfileIntensity(profile))>=7&&!goalProgramGuidance(goal,profile).concerns;
  const compounds=compoundScheduleTargets(goal,direction,highIntensity);
  const hasOwnCompoundTargets=compounds.length>0;
  if(rank===0&&Number(selectedTimePlan?.strengthMinutes)>0)compounds.push(...compoundScheduleTargets(goal,"Strength foundation",highIntensity));
  if(compounds.length)sections.splice(1,0,{title:"Compound lifts",rows:compounds.map(item=>({label:`${item.target.direction==="Strength foundation"?"Strength · ":""}${item.area}`,value:item.value,checkLabel:`${item.target.direction} · Compound blocks · ${item.area}`,target:item.target}))});
  return {direction,rank,sections:hasOwnCompoundTargets?sections.filter(section=>!["Workout types","Starting volume"].includes(section.title)):sections};
 });
}
