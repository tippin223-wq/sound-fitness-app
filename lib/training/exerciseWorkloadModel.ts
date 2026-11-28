/** Editorial workload attribution, not measured activation, force, or hypertrophy. */
export type WorkloadMuscle='chest'|'deltoids'|'biceps'|'triceps'|'forearm'|'abs'|'obliques'|'quadriceps'|'hamstring'|'gluteal'|'calves'|'trapezius'|'upper-back'|'lower-back'|'adductors'|'hip-flexors'|'tibialis'|'neck';
export type WorkloadProfile={exerciseId:string;name:string;pattern:string;classification:'compound'|'isolation'|'mobility'|'cardio'|'unmapped';confidence:'editorial-pattern'|'metadata-estimate'|'unmapped';modelVersion:1;contributions:Array<{muscle:WorkloadMuscle;percent:number;role:'primary'|'secondary'|'stabilizer'}>;demands:{core:number;lowerBack:number};basis:string};
type Weights=Partial<Record<WorkloadMuscle,number>>;
export const workloadPatternProfiles:Record<string,Weights>={
 'walking':{quadriceps:25,gluteal:25,hamstring:15,calves:20,abs:10,'lower-back':5},
 'cycling':{quadriceps:40,gluteal:25,hamstring:15,calves:10,abs:5,'lower-back':5},
 'swimming':{'upper-back':25,deltoids:20,chest:10,triceps:10,abs:15,gluteal:10,quadriceps:10},
 'rowing':{quadriceps:25,gluteal:20,'upper-back':25,biceps:10,abs:10,'lower-back':10},
 'squat':{quadriceps:35,gluteal:25,adductors:10,'lower-back':15,abs:15},
 'hinge':{hamstring:35,gluteal:25,'lower-back':25,abs:10,'upper-back':5},
 'lunge':{quadriceps:40,gluteal:30,hamstring:5,adductors:5,'lower-back':8,abs:12},
 'step-up':{quadriceps:40,gluteal:35,hamstring:5,calves:5,abs:10,'lower-back':5},
 'hip-thrust-bridge':{gluteal:60,hamstring:10,quadriceps:5,'lower-back':15,abs:10},
 'knee-extension':{quadriceps:100},'knee-flexion':{hamstring:100},
 'hip-abduction':{gluteal:90,abs:5,'lower-back':5},'hip-adduction':{adductors:100},
 'hip-internal-rotation':{gluteal:60,adductors:30,abs:10},'hip-external-rotation':{gluteal:90,abs:10},
 'calf-raise':{calves:100},'tibialis-raise':{tibialis:100},
 'chest-press':{chest:55,triceps:25,deltoids:15,abs:5},
 'shoulder-press':{deltoids:50,triceps:25,'upper-back':5,abs:12,'lower-back':8},
 'chest-fly':{chest:90,deltoids:10},'lateral-raise':{deltoids:90,trapezius:10},
 'row':{'upper-back':45,biceps:20,deltoids:10,'lower-back':15,abs:10},
 'vertical-pull':{'upper-back':60,biceps:25,forearm:5,abs:10},
 'pullover':{'upper-back':65,chest:15,triceps:10,abs:10},
 'reverse-fly':{deltoids:50,'upper-back':35,trapezius:15},
 'curl':{biceps:90,forearm:10},'triceps-extension':{triceps:100},
 'wrist-flexion':{forearm:100},'wrist-extension':{forearm:100},'wrist-rotation':{forearm:100},
 'shoulder-internal-rotation':{deltoids:70,chest:30},'shoulder-external-rotation':{deltoids:70,'upper-back':30},
 'scapular-control':{'upper-back':60,trapezius:40},
 'rotation':{obliques:60,abs:20,gluteal:10,'lower-back':10},
 'anti-rotation':{obliques:55,abs:30,'lower-back':10,gluteal:5},
 'flexion':{abs:90,'hip-flexors':10},'anti-extension':{abs:70,obliques:20,gluteal:10},
 'anti-lateral-flexion':{obliques:70,abs:15,'lower-back':15},
 'carry':{forearm:20,trapezius:15,abs:25,obliques:15,'lower-back':15,gluteal:10},
 'crawl':{abs:30,obliques:15,deltoids:20,quadriceps:15,gluteal:15,'lower-back':5},
 'jump':{quadriceps:35,gluteal:30,calves:20,hamstring:10,abs:5},
 'sprint':{hamstring:30,gluteal:25,quadriceps:20,calves:15,abs:10},
 'throw':{deltoids:25,chest:15,triceps:15,obliques:20,abs:15,gluteal:10},
 'mobility':{abs:25,obliques:25,gluteal:25,'hip-flexors':25},
 'breathing-bracing':{abs:60,obliques:40},
 'neck-flexion':{neck:100},'neck-extension':{neck:100},'neck-rotation':{neck:100},
 'integrated-movement':{quadriceps:20,gluteal:20,deltoids:15,'upper-back':15,abs:15,'lower-back':10,triceps:5},
};
const normalize=(text:string)=>text.toLowerCase().replace(/[^a-z0-9]/g,'');
const muscleFromLabel=(text:string):WorkloadMuscle|undefined=>{
 const n=text.toLowerCase();
 if(/low.*back|erector|lumbar/.test(n))return 'lower-back';
 if(/lat\b|mid.*back|upper.*back|rhomboid/.test(n))return 'upper-back';
 if(/trap/.test(n))return 'trapezius';if(/neck|cervical/.test(n))return 'neck';
 if(/pec|chest/.test(n))return 'chest';if(/delt|shoulder|rotator/.test(n))return 'deltoids';
 if(/tricep/.test(n))return 'triceps';if(/bicep/.test(n))return 'biceps';if(/forearm|grip|wrist/.test(n))return 'forearm';
 if(/oblique/.test(n))return 'obliques';if(/core|abdom|\babs\b|brace/.test(n))return 'abs';
 if(/quad/.test(n))return 'quadriceps';if(/hamstring/.test(n))return 'hamstring';if(/glut|hip stabil/.test(n))return 'gluteal';
 if(/adduct/.test(n))return 'adductors';if(/calf|calves|soleus/.test(n))return 'calves';if(/tibial/.test(n))return 'tibialis';if(/hip.flex/.test(n))return 'hip-flexors';
};
export function rateExerciseWorkload(input:{id:string;name:string;pattern?:string;muscles?:string;primaryMuscles?:readonly string[];secondaryMuscles?:readonly string[]}):WorkloadProfile{
 const name=input.name.toLowerCase().replace(/[–—-]/g,' '),pattern=(input.pattern||'').replace(/^core-/,'');
 let key=Object.keys(workloadPatternProfiles).find(key=>normalize(key)===normalize(pattern));
 // More-specific names take priority over legacy broad movement mappings.
 const rules:Array<[RegExp,string]>=[[/rowing|indoor row/,'rowing'],[/walking|walk|hiking|marching|elliptical|shuffle/,'walking'],[/cycling|bike|bicycle/,'cycling'],[/swimming|swim/,'swimming'],[/running|jog|sprint/,'sprint'],[/hip.thrust|glute.bridge|frog.pump|glute.extension|kickback/,'hip-thrust-bridge'],[/romanian|stiff.leg|good.morning|hip.hinge|deadlift/,'hinge'],[/split.squat|lunge/,'lunge'],[/step.up|step.down/,'step-up'],[/squat|leg.press|sit.to.stand/,'squat'],[/leg.curl|hamstring.curl/,'knee-flexion'],[/leg.extension/,'knee-extension'],[/hip.abduct|lateral.walk|clamshell/,'hip-abduction'],[/hip.adduct/,'hip-adduction'],[/calf|heel.raise/,'calf-raise'],[/tibialis|toe.raise/,'tibialis-raise'],[/overhead.press|shoulder.press|push.press/,'shoulder-press'],[/bench.press|chest.press|floor.press|push.up/,'chest-press'],[/reverse.fly|rear.delt/,'reverse-fly'],[/chest.fly|pec.fly/,'chest-fly'],[/lateral.raise/,'lateral-raise'],[/\brow\b|bent.over.row/,'row'],[/pull.up|pulldown|pull.down|chin.up/,'vertical-pull'],[/tricep|pushdown|pressdown/,'triceps-extension'],[/bicep|hammer.curl|preacher.curl/,'curl'],[/side.plank|suitcase/,'anti-lateral-flexion'],[/pallof/,'anti-rotation'],[/plank|dead.bug|bird.dog|rollout/,'anti-extension'],[/carry/,'carry']];
 key=rules.find(([pattern])=>pattern.test(name))?.[1]||key;
 let weights:Weights=key?{...workloadPatternProfiles[key]}:{};
 let confidence:WorkloadProfile['confidence']=key?'editorial-pattern':'metadata-estimate';
 if(!key){
  const primary=input.primaryMuscles||[],secondary=input.secondaryMuscles||[];
  for(const label of primary){const muscle=muscleFromLabel(label);if(muscle)weights[muscle]=(weights[muscle]||0)+4;}
  for(const label of secondary){const muscle=muscleFromLabel(label);if(muscle)weights[muscle]=(weights[muscle]||0)+1;}
  if(!Object.keys(weights).length)for(const label of (input.muscles||'').split(/[•/;,]/)){const muscle=muscleFromLabel(label);if(muscle)weights[muscle]=(weights[muscle]||0)+1;}
 }
 const isolation=Boolean(key&&/knee-|hip-abduc|hip-adduc|hip-.*rotation|calf-|tibialis-|chest-fly|lateral-raise|reverse-fly|^curl$|triceps-|wrist-|shoulder-.*rotation|scapular-|neck-/.test(key));
 const supported=/chest.supported|bench.supported|seated|lying|supine|machine|leg.press|preacher/.test(name)&&!/unsupported/.test(name);
 if(supported){
  if(weights['lower-back'])weights['lower-back']*=.2;
  if(weights.abs)weights.abs*=.35;if(weights.obliques)weights.obliques*=.35;
  // A supported isolation targets its listed movers; no invented stabilizer quota.
  if(isolation){delete weights['lower-back'];delete weights.abs;delete weights.obliques;}
 }else if(/standing|single.leg|one.arm|single.arm|unilateral/.test(name)&&isolation){weights.abs=Math.max(weights.abs||0,5);weights['lower-back']=Math.max(weights['lower-back']||0,3);}
 if(/push.up/.test(name)){weights.abs=18;weights['lower-back']=3;}
 if(/back.extension|reverse.hyper|superman/.test(name)){weights={'lower-back':60,gluteal:20,hamstring:10,abs:10};key='back-extension';}
 const total=Object.values(weights).reduce((sum,value)=>sum+(value||0),0);
 if(!total)confidence='unmapped';
 const entries=Object.entries(weights).filter(([,weight])=>weight&&weight>0).map(([muscle,weight])=>({muscle:muscle as WorkloadMuscle,raw:weight!/total*100}));
 // Largest-remainder rounding makes each mapped exercise total exactly 100%.
 const rounded=entries.map(entry=>({...entry,percent:Math.floor(entry.raw)}));
 let remaining=total?100-rounded.reduce((sum,entry)=>sum+entry.percent,0):0;
 for(const entry of [...rounded].sort((a,b)=>(b.raw-b.percent)-(a.raw-a.percent))){if(!remaining)break;entry.percent++;remaining--;}
 const stabilizers=new Set<WorkloadMuscle>(['lower-back','abs','obliques']);
 const contributions=rounded.filter(entry=>entry.percent>0).map(entry=>({muscle:entry.muscle,percent:entry.percent,role:(stabilizers.has(entry.muscle)&&!/^anti-|rotation|flexion|breathing|back-extension/.test(key||'')?'stabilizer':entry.percent>=25?'primary':'secondary') as 'primary'|'secondary'|'stabilizer'})).sort((a,b)=>b.percent-a.percent);
 return {exerciseId:input.id,name:input.name,pattern:key||input.pattern||'Unmapped',classification:!total?'unmapped':/mobility|stretch|rotation drill/.test(name)||key==='mobility'?'mobility':/running|cycling|swimming|walking|rowing/.test(name)?'cardio':isolation?'isolation':'compound',confidence,modelVersion:1,contributions,demands:{core:Math.min(10,Math.round(((weights.abs||0)+(weights.obliques||0))/Math.max(total,1)*30)),lowerBack:Math.min(10,Math.round((weights['lower-back']||0)/Math.max(total,1)*30))},basis:'Original editorial workload attribution. Percentages sum to 100% of assigned emphasis, not measured EMG, force, growth or injury risk. Technique, load, support and anatomy can change demands.'};
}
