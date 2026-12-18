// Qualitative screening for a typical setup. No force estimates or injury predictions.
const patterns = {
  Neck:/\b(neck|cervical)\b/,
  Shoulder:/\b(shoulders?|delts?|rotator cuff)\b/,
  Elbow:/\b(elbows?|biceps?|triceps?)\b/,
  Wrist:/\b(wrists?|hands?|forearms?|fingers?)\b/,
  Chest:/\b(chest|pecs?|ribs?)\b/,
  "Upper back":/\b(upper back|mid back|thoracic|traps?)\b/,
  "Lower back":/\b(lower back|low back|lumbar|sciatica)\b/,
  Hip:/\b(hips?|glutes?|groin|pelvis)\b/,
  Thigh:/\b(thighs?|quads?|quadriceps|hamstrings?)\b/,
  Knee:/\b(knees?|kneecaps?|patella)\b/,
  Calf:/\b(calves|calf|shins?)\b/,
  Ankle:/\b(ankles?|achilles|feet|foot|heels?|toes?)\b/,
};
export type Area=keyof typeof patterns;
export const areas=Object.keys(patterns) as Area[];
type Load="Direct"|"Possible"|"Minimal"|"Unknown";
type Exposure={compression:Load;tension:Load};
export type Anatomy=Partial<Record<Area,Exposure>>;
export function painAreas(profile:Record<string,unknown>={}):Area[]{
 const body=profile.bodyStatus as {painArea?:unknown;painLevel?:unknown}|undefined;
 const active=Array.isArray(profile.injuries)?profile.injuries.filter(item=>item&&Number(item.painLevel)>0).map(item=>item.region):[];
 const reported=[...active,body?.painLevel===0||body?.painLevel==="0"?"":body?.painArea,profile.currentPain==="No"?"":profile.painAreas];
 const text=String(reported??"").toLowerCase().replace(/[-_]/g," ");
 return areas.filter(area=>patterns[area].test(text)||(/\bback\b/.test(text)&&!/\b(upper|mid|lower|low) back\b/.test(text)&&area.endsWith("back")));
}

// Only these specific supported setups are eligible for lower-limb care.
// Pack contact and calf support are intentional and distinct from active loading.
export const supportedSteps = {
 "recovery-breathing":"Relaxed breathing",
 "recovery-body-scan":"Supported body scan",
 "recovery-jaw-release":"Resting jaw release",
 "recovery-hand-release":"Resting hand release",
 "recovery-elevation":"Supported leg elevation",
 "recovery-cold-pack":"Towel-wrapped ice pack",
} as const;

const arms:Area[]=["Shoulder","Elbow","Wrist"];
export function exerciseAnatomy(name:string,modifiers:readonly string[]=[]):Anatomy{
 const result:Anatomy={};
 const put=(parts:Area[],compression:Load,tension:Load)=>{
  // Overlapping movement rules can add demands, never erase a stronger one.
  const rank={Unknown:0,Minimal:1,Possible:2,Direct:3};
  for(const part of parts){
   const previous=result[part];
   result[part]={
    compression:previous&&rank[previous.compression]>rank[compression]?previous.compression:compression,
    tension:previous&&rank[previous.tension]>rank[tension]?previous.tension:tension,
   };
  }
 };
 const n=[name,...modifiers].join(" ").toLowerCase().replace(/[-–_/]+/g," ");
 // The legacy support check never specified a body region.
 if(n==="injury compression care check"){put(areas,"Unknown","Unknown");return result;}
 if(Object.values(supportedSteps).some(step=>step.toLowerCase()===name.toLowerCase()&&!modifiers.length)){
  put(["Thigh","Knee","Ankle"],"Minimal","Minimal");
  put(["Hip","Calf"],"Possible","Minimal");
  if(n==="supported leg elevation")put(["Calf"],"Direct","Minimal");
  if(n==="resting hand release")put(["Wrist"],"Unknown","Possible");
  return result;
 }
 if(/good morning|back extension|pancake|twist|crunch|sit up|hanging leg raise|offset hold/.test(n))put(["Hip","Lower back"],"Possible","Direct");
 if(/cable abduction|hip dip|clamshell|adductor|couch stretch/.test(n))put(["Hip","Thigh"],"Possible","Direct");
 if(/pec deck|skullcrusher|pushdown|overhead extension|trx [yt] raise/.test(n))put(["Shoulder","Elbow"],"Possible","Direct");
 if(/pronation|supination/.test(n))put(["Wrist"],"Possible","Direct");
 if(/renegade|body saw|mountain climber|pike|fallout|turkish get up|man maker/.test(n))put(arms,"Direct","Direct");
 if(/breathing/.test(n))put(["Chest"],"Unknown","Possible");
 const seated=/\b(seated|sitting|supine|lying|prone|reclined|chest supported)\b/.test(n);
 const upright=/\b(standing|good morning|cable abduction|offset hold|wall|cross body shoulder|small arm circles|supported lat reach|carry|farmer|wood chop|swing|clean|slam|throw|chest pass|landmine|pallof|cable hold|hip shift|bent over|overhead press|face pull|lateral raise|front raise|cable kickback|pull through)\b/.test(n);
 const locomotion=/single leg hop|turkish get up|man maker|walk|hiking|running|jog|march|shuffle|balance|landing|jump|sprint|step |step$|stair|track |shuttle|tennis|basketball|football|volleyball|racquet|golf|pickleball|elliptical|burpee|sled|acceleration/.test(n);
 const lift=/squat|lunge|deadlift|\brdl\b|hinge|thruster|leg press|kettlebell/.test(n);
 if(!seated&&(upright||locomotion||lift)) {
  put(["Knee","Hip","Ankle"],"Direct",locomotion||lift?"Direct":"Possible");
  put(["Thigh","Calf"],"Unknown",locomotion||lift?"Direct":"Possible");
  put(["Lower back"],"Possible",lift?"Direct":"Possible");
 }
 if(/leg press|seated squat/.test(n))put(["Knee","Hip","Ankle"],"Direct","Direct");
 if(/bench press|incline db press|shoulder press|arnold press|one arm db row|pushing|plank|push up/.test(n)&&!seated)put(["Knee","Ankle"],"Possible","Possible");
 if(/kneeling|couch stretch|bird dog|cat cow|crawl|rollout|ab wheel/.test(n))put(["Knee"],"Direct","Possible");
 if(/cycling|bike|rowing|swim|bridge|hip thrust|frog pump|hip rotation|hip mobility|figure four|world.s greatest/.test(n)){
  put(["Hip","Knee","Ankle"],"Possible","Possible");put(["Thigh","Hip"],"Possible","Direct");
 }
 if(/seated ankle circles|ankle dorsiflexion/.test(n))put(["Knee"],"Possible","Possible");
 if(/knee (extension|flexion)|leg (extension|curl)|quad stretch/.test(n))put(["Thigh","Knee"],"Direct","Direct");
 if(/hip (abduction|adduction|internal|external|flexor)|hamstring|glute|kickback/.test(n))put(["Hip","Thigh"],"Possible","Direct");
 if(!/foam roll/.test(n)&&/ankle|calf|tibialis/.test(n))put(["Ankle","Calf"],seated?"Unknown":"Direct","Direct");
 if(/calf raise|tibialis raise/.test(n)&&!seated)put(["Knee","Hip"],"Direct","Possible");
 if(/push up|plank|crawl|bird dog|cat cow|rollout|ab wheel|burpee/.test(n))put(arms,"Direct","Direct");
 if(!/leg press/.test(n)&&/\bpress\b|push up|pullover|fly|wall chest|\brow\b|rowing|pull up|pulldown|chin up|vertical pull|swim|throw|chest pass|slam|sled|clean|thruster|plank|yt raise|wood chop|cable hold/.test(n)){
  put(["Shoulder","Elbow"],"Direct","Direct");put(["Wrist"],"Possible","Direct");
 }
 if(/shoulder|scapular|delt|lateral raise|front raise|face pull|lat reach|arm circles|wall slide/.test(n))put(["Shoulder"],"Possible","Direct");
 if(/chest (press|fly|pass|stretch)|pec deck|bench|push up|incline db press/.test(n))put(["Chest"],"Unknown","Direct");
 if(/curl|triceps|biceps/.test(n)&&!/leg curl/.test(n))put(["Elbow","Wrist"],"Possible","Direct");
 if(/wrist|carry|farmer|dumbbell|barbell|\bdb\b|deadlift/.test(n))put(["Wrist"],"Possible","Direct");
 if(/\brow\b|rowing|pull up|pulldown|chin up|lat reach|scapular|thoracic|face pull|reverse fly/.test(n))put(["Upper back"],"Possible","Direct");
 if(/rotation|rotational|chop|pallof|plank|dead bug|bird dog|cat cow|ab wheel|rollout|crawl|carry|bracing|anti extension|flexion|integrated movement|mobility/.test(n)&&!/neck|wrist|shoulder|knee/.test(n))put(["Lower back"],"Possible","Possible");
 if(/neck/.test(n))put(["Neck"],"Possible","Direct");
 if(/foam roll/.test(n))put([/calf/.test(n)?"Calf":/quad/.test(n)?"Thigh":/glute/.test(n)?"Hip":"Upper back"],"Direct","Possible");
 return result;
}
export function loadConflicts(profile:Anatomy,protectedAreas:Area[]){
 return protectedAreas.filter(area=>{
  const entry=profile[area];
  return entry&&[entry.compression,entry.tension].some(value=>value==="Direct"||value==="Possible");
 });
}
