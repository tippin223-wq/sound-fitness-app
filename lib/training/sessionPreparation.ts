import type {SessionExercise} from '../programs/sessionExercises';

export type PreparationArea = 'legs' | 'hips' | 'push' | 'pull' | 'shoulders' | 'core' | 'ankles';
export type PreparationMovement = SessionExercise & {
  id: string;
  areas: PreparationArea[];
  instructions: string[];
};
const movement=(id:string,name:string,areas:PreparationArea[],reps:string,instructions:string[]):PreparationMovement=>({id,name,areas,reps,sets:1,restSeconds:15,instructions});

// Original starter entries, kept separate from the published exercise/media bank.
export const bodyweightWarmupLibrary:PreparationMovement[] = [
 movement('warmup-squat','Bodyweight squat',['legs'],'8–10 easy reps',['Stand with feet comfortably apart.','Sit back and bend your knees within a comfortable range, then stand tall.']),
 movement('warmup-bridge','Glute bridge',['hips'],'8–10 easy reps',['Lie on your back with knees bent and feet flat.','Press through your feet, gently lift your hips, then lower without arching your back.']),
 movement('warmup-hinge','Bodyweight hip hinge',['hips'],'8–10 easy reps',['Stand with soft knees and hands on your hips.','Send your hips back with a long spine, then stand tall.']),
 movement('warmup-lunge','Supported reverse lunge',['legs'],'5–6 per side',['Use a wall for balance.','Step one foot back and lower only as far as comfortable; return and alternate.']),
 movement('warmup-wall-push','Wall push-up',['push'],'8–10 easy reps',['Place hands on a wall at chest height and step back slightly.','Bend your elbows to approach the wall, then gently push away.']),
 movement('warmup-scapular','Standing scapular squeeze',['pull'],'10 controlled reps',['Stand tall with arms relaxed.','Gently draw shoulder blades back and down; release without shrugging.']),
 movement('warmup-wall-slide','Wall slide',['shoulders','pull'],'8 slow reps',['Stand with your back near a wall and elbows bent.','Slide your arms upward only within a comfortable range; keep ribs relaxed.']),
 movement('warmup-arm-circle','Small arm circles',['shoulders','push'],'8 each direction',['Extend arms comfortably out to the sides.','Make small controlled circles, then reverse; keep shoulders relaxed.']),
 movement('warmup-bird-dog','Bird dog',['core'],'5 per side',['Start on hands and knees.','Extend the opposite arm and leg without rotating your trunk; return and alternate.']),
 movement('warmup-dead-bug','Dead bug heel tap',['core'],'6 per side',['Lie on your back with knees above hips.','Keep your back comfortable as you lower one heel toward the floor, return and alternate.']),
 movement('warmup-calf','Supported calf raise',['ankles'],'10 easy reps',['Hold a wall lightly for balance.','Rise onto the balls of your feet and lower slowly.']),
 movement('warmup-ankle','Standing ankle rock',['ankles','legs'],'8 per side',['In a short staggered stance, hold a wall for balance.','Move the front knee forward over your toes while keeping the heel down.']),
];

export const mobilityLibrary:PreparationMovement[] = [
 movement('mobility-quad','Standing quad stretch',['legs'],'20–30 sec per side',['Hold a wall for balance and gently bring one heel toward your seat.','Keep knees close and hips level; avoid pulling hard on the foot.']),
 movement('mobility-hamstring','Supine hamstring stretch',['hips','legs'],'20–30 sec per side',['Lie on your back and support one thigh behind the knee.','Gently straighten that knee until you feel mild tension; keep your neck relaxed.']),
 movement('mobility-hip-flexor','Standing hip-flexor stretch',['hips'],'20–30 sec per side',['Take a short split stance with support for balance.','Gently tuck your pelvis and shift forward until the front of the back hip feels a mild stretch.']),
 movement('mobility-figure-four','Seated figure-four stretch',['hips'],'20–30 sec per side',['Sit on a stable chair and rest one ankle over the opposite thigh if comfortable.','Keep your back long and lean forward slightly without pressing on your knee.']),
 movement('mobility-adductor','Supported side-to-side hip shift',['legs','hips'],'6 slow shifts per side',['Stand with feet wide and use support for balance.','Shift gently toward one side while keeping the other leg long, then alternate.']),
 movement('mobility-chest','Wall chest stretch',['push'],'20–30 sec per side',['Rest a forearm on a wall with the elbow below shoulder height.','Turn your body slightly away until you feel mild tension across the chest.']),
 movement('mobility-shoulder','Cross-body shoulder stretch',['shoulders','push'],'20–30 sec per side',['Bring one arm gently across your chest.','Support it above the elbow with the other arm; keep shoulders down.']),
 movement('mobility-lat','Supported lat reach',['pull'],'20–30 sec',['Place hands on a stable counter and step back.','Send hips back and lower your chest gently between your arms without forcing your shoulders.']),
 movement('mobility-thoracic','Seated thoracic rotation',['pull','core'],'5 slow turns per side',['Sit tall with feet supported and arms crossed over your chest.','Rotate gently through your upper back while keeping hips facing forward.']),
 movement('mobility-cat-cow','Gentle cat–cow',['core'],'6 slow cycles',['Start on hands and knees.','Alternate a small comfortable rounding and lengthening of your back with relaxed breathing.']),
 movement('mobility-calf','Wall calf stretch',['ankles'],'20–30 sec per side',['Face a wall with one foot behind you.','Keep the back heel down and knee comfortably straight as you shift forward.']),
 movement('mobility-ankle','Seated ankle circles',['ankles'],'6 each direction per side',['Sit with one foot lifted slightly from the floor.','Circle the ankle slowly in each direction without forcing the range.']),
];
export const preparationGuidance = {
  warmup:'Begin with 5 minutes of easy marching or walking, then complete these bodyweight movements at an easy effort.',
  cooldown:'Walk slowly for about 5 minutes, then use gentle mobility. Breathe normally; stop any movement that causes pain.',
  sources:['https://www.heart.org/en/healthy-living/exercise-and-physical-activity/fitness-basics/warm-up-cool-down','https://www.heart.org/en/healthy-living/exercise-and-physical-activity/fitness-basics/flexibility-exercise-stretching'],
};
const patterns:Array<[PreparationArea,RegExp]> = [
 ['legs',/squat|lunge|leg press|step.up|leg extension|run|jog|cycl|bike|walk|hike|jump/],
 ['hips',/deadlift|hinge|hip|glute|bridge|hamstring|leg curl|good morning|swing/],
 ['push',/bench|chest|push.up|pushup|press|tricep|dip|fly/],
 ['pull',/row|pull|chin.up|bicep|curl|lat\b/],
 ['shoulders',/shoulder|overhead|lateral raise|delt|swim/],
 ['core',/core|plank|pallof|dead bug|bird dog|carry|crunch|sit.up/],
 ['ankles',/calf|ankle|run|jog|walk|hike|jump/],
];
export function sessionPreparation(exercises:SessionExercise[],programId?:string) {
 if(programId?.startsWith("custom-")||programId?.startsWith("recovery-modality-"))return {warmup:[],cooldown:[]};
 const scored=patterns.map(([area,pattern],index)=>({area,index,score:exercises.filter(e=>pattern.test(e.name.toLowerCase())).length})).filter(item=>item.score>0).sort((a,b)=>b.score-a.score||a.index-b.index);
 const areas=scored.length?scored.slice(0,3).map(item=>item.area):['legs','shoulders'] as PreparationArea[];
 const choose=(library:PreparationMovement[])=>{
  const chosen:PreparationMovement[]=[];
  for(const area of areas){const item=library.find(item=>item.areas.includes(area)&&!chosen.includes(item));if(item)chosen.push(item);}
  for(const item of library.filter(item=>item.areas.some(area=>areas.includes(area)))){if(chosen.length>=2)break;if(!chosen.includes(item))chosen.push(item);}
  // Shoulder-only sessions have just one direct stretch. Include a supported lat reach.
  if(chosen.length<2&&areas.includes("shoulders")){
   const reach=library.find(item=>item.id==="mobility-lat");
   if(reach&&!chosen.includes(reach))chosen.push(reach);
  }
  return chosen;
 };
 return {warmup:choose(bodyweightWarmupLibrary),cooldown:choose(mobilityLibrary)};
}
