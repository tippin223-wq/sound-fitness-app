import {exerciseLibrary} from "../training/exerciseLibrary";
import {CORE_MOVEMENT_PATTERN_CARD_DEFINITIONS,coreMovementPatternCardToExercise,getCoreMovementPatternSemanticVariations} from "../training/coreMovementPatternCards";
export type ExerciseReference={requestedName:string;coreMovementName?:string;libraryId:string;libraryName:string;image:string;cue:string;variationId?:string;variationName:string;variations:Array<{id:string;name:string;libraryId:string;image:string}>};
const key=(value:string)=>value.toLowerCase().replace(/\bdb\b/g,"dumbbell").replace(/\bbb\b/g,"barbell").replace(/single.arm/g,"one arm").replace(/[^a-z0-9]/g,"");
const families=CORE_MOVEMENT_PATTERN_CARD_DEFINITIONS.map(definition=>({definition,exercise:coreMovementPatternCardToExercise(definition),variations:getCoreMovementPatternSemanticVariations(definition.id)}));
const catalog=[...exerciseLibrary,...families.map(family=>family.exercise)];
const aliases:Record<string,string>={easycardio:"Walking",romaniandeadlift:"Romanian Deadlift",cablehipabduction:"Cable Abduction",bandlateralwalk:"Band Walk",bandhiphinge:"Hip Hinge",legcurl:"Seated Hamstring Curl",seatedlegcurl:"Seated Hamstring Curl",seatedlegcurlmachine:"Seated Hamstring Curl",hamstringcurl:"Seated Hamstring Curl",benchpress:"Barbell Bench Press",squat:"Bodyweight Squat",backsquat:"Barbell Back Squat",supportedrow:"Chest Supported Row",onearmrow:"One Arm DB Row",dumbbellpress:"DB Shoulder Press",chestpressmachine:"Chest Press",seatedrowmachine:"Seated Row",legpressmachine:"Leg Press",latpulldownmachine:"Lat Pulldown",standingcalfraise:"Standing Calf Raise",dumbbellhiphinge:"DB Romanian Deadlift",dumbbellgobletsquat:"Goblet Squat",dumbbellsquat:"Goblet Squat",dumbbelllateralraise:"Lateral Raise",standingbandpallofpress:"Pallof Press",tricepspressdown:"Triceps Pushdown",cabletricepspressdown:"Triceps Pushdown",reversefly:"Rear Delt Fly",neutralgrippulldown:"Lat Pulldown"};
const familyRules:Array<[RegExp,string]>=[
 [/hip.abduct|band.lateral.walk|clamshell/,"core-hip-abduction"],[/hip.adduct|adductor/,"core-hip-adduction"],
 [/leg.curl|hamstring.curl/,"core-knee-flexion"],[/calf|heel.raise/,"core-calf-raise"],
 [/hip.thrust|glute.bridge|frog.pump/,"core-hip-thrust-bridge"],[/split.squat|lunge/,"core-lunge"],[/step.up|step.down/,"core-step-up"],
 [/deadlift|hip.hinge|good.morning/,"core-hinge"],[/squat|sit.to.stand|leg.press/,"core-squat"],
 [/external.rotation/,"core-shoulder-external-rotation"],[/pallof/,"core-anti-rotation"],[/side.plank/,"core-anti-lateral-flexion"],[/dead.bug|bird.dog|plank|heel.tap/,"core-anti-extension"],
 [/triceps|pushdown|pressdown/,"core-triceps-extension"],[/curl/,"core-curl"],[/pull.up|pulldown|pull.down/,"core-vertical-pull"],
 [/reverse.fly|rear.delt/,"core-reverse-fly"],[/pull.apart/,"core-scapular-control"],[/row/,"core-row"],[/lateral.raise/,"core-lateral-raise"],
 [/overhead.press|shoulder.press/,"core-shoulder-press"],[/push.up|chest.press|bench.press|floor.press|incline.press/,"core-chest-press"],
 [/chest.fly|cable.fly/,"core-chest-fly"],[/carry/,"core-carry"],[/medicine.ball|med.ball/,"core-throw"],
 [/breathing/,"core-breathing-bracing"],[/hip.rotat/,"core-hip-external-rotation"],
 [/mobility|cat.cow|hip.flexor|ankle.rock|ankle.circle|shoulder.circle|overhead.reach|stretch|thoracic|lat.reach|knee.roll|side.lying.rotation|trunk.rotation|hip.movement/,"core-mobility"],
 ];
const match=(name:string)=>{const normalized=key(name);const exact=catalog.find(exercise=>key(exercise.name)===normalized||key(exercise.id)===normalized);if(exact)return {exercise:exact,family:families.find(f=>f.variations.some(v=>key(v.name)===normalized)) || families.find(f=>f.exercise.id===exact.id),variation:undefined};for(const family of families){const variation=family.variations.find(v=>key(v.name)===normalized||v.aliases.some(alias=>key(alias)===normalized));if(variation)return {exercise:family.exercise,family,variation};}return null;};
export function resolveProgramExercise(name:string):ExerciseReference|null {
 let result=match(name)||match(aliases[key(name)] || "");
 if(!result){const text=name.toLowerCase();const aerobicId=/rowing|(?:easy|steady) row/.test(text)?"indoor-rowing":/run|jog/.test(text)?/walk/.test(text)?"run-walk":"easy-running":/stationary.*cycl/.test(text)?"stationary-cycling":/cycl|(?:easy|steady|long) ride/.test(text)?"cycling":/elliptical/.test(text)?"elliptical":/pool.walk|water.leg/.test(text)?"pool-walking":/swim/.test(text)?"swimming":/hike|hiking|trail/.test(text)?"hiking":/hill.walk/.test(text)?"incline-walking":/walk/.test(text)&&!/band|lunge/.test(text)?"walking":/march/.test(text)?"marching":/shuffle|footwork|direction.change|deceleration/.test(text)?"lateral-shuffle":/single.leg.balance|single.leg.stance/.test(text)?"single-leg-balance":undefined;
  const exercise=aerobicId?exerciseLibrary.find(item=>item.id===aerobicId):undefined;if(exercise)result={exercise,family:undefined,variation:undefined};}
 if(!result){const rule=familyRules.find(([pattern])=>pattern.test(name.toLowerCase()));const family=rule?families.find(f=>f.exercise.id===rule[1]):undefined;if(family)result={exercise:family.exercise,family,variation:undefined};}
 if(!result)return null;
 if(!result.family && !["walking","incline-walking","hiking","easy-running","run-walk","cycling","stationary-cycling","indoor-rowing","swimming","pool-walking","elliptical","marching","lateral-shuffle","single-leg-balance"].includes(result.exercise.id)){const rule=familyRules.find(([pattern])=>pattern.test(name.toLowerCase()));if(rule)result.family=families.find(f=>f.exercise.id===rule[1]);}
 const {exercise,family,variation}=result;
 const variations=(family?.variations || []).map(item=>{const concrete=exerciseLibrary.find(exercise=>key(exercise.name)===key(item.name));return {id:item.id,name:item.name,libraryId:concrete?.id || family!.exercise.id,image:concrete?.image || family!.exercise.image};});
 const groups=[["walking","incline-walking","hiking"],["easy-running","run-walk"],["cycling","stationary-cycling"]];
 const group=groups.find(group=>group.includes(exercise.id));if(!variations.length&&group)for(const id of group){const option=exerciseLibrary.find(item=>item.id===id)!;variations.push({id:option.id,name:option.name,libraryId:option.id,image:option.image});}
 return {requestedName:name,coreMovementName:family?.exercise.name||exercise.name,libraryId:exercise.id,libraryName:exercise.name,image:exercise.image,cue:exercise.cue,variationId:variation?.id,variationName:variation?.name || name,variations};
}
