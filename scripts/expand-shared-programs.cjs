const crypto=require('node:crypto');
const presets=require('./program-category-presets.cjs');
const sources=['https://www.cdc.gov/physical-activity-basics/guidelines/adults.html','https://www.niddk.nih.gov/health-information/weight-management/adult-overweight-obesity/eating-physical-activity','https://www.nhs.uk/live-well/exercise/how-to-improve-strength-flexibility/'];
const slug=value=>value.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const nutritionPolicy='Use saved individual targets and respect allergies. This template does not prescribe a calorie deficit or treat a medical condition.';
module.exports=function expand(definitions=presets){
 const programs=Object.entries(definitions).flatMap(([category,rows])=>rows.trim().split('\n').map(row=>{
  const [title,w,f,focusText]=row.split('|');const weeks=Number(w),sessionsPerWeek=Number(f),focus=focusText.split(';');
  const id=`studio-${slug(category)}-${slug(title)}`;const activities=[];
  const endurance=category==='Muscular Endurance';
  const nutrition=category==='Nutrition',recovery=category==='Recovery',mobility=category==='Mobility';
  const strength=['Build Muscle','Strength','Lose Fat','General Health','Maintain','Sports','Specialty','Muscular Endurance'].includes(category);
  const progression=nutrition?['Establish meal routines and record a starting pattern.','Repeat the food practices that fit your preferences and schedule.','Review consistency, appetite and training energy; adapt saved targets with your coach.']:recovery?['Start with brief comfortable movement; rest when needed.','Keep effort easy and shorten sessions if recovery worsens.','Review readiness before returning to the usual training dose.']:mobility?['Explore a comfortable active range without forcing it.','Repeat controlled movements; increase range only when comfortable.','Compare movement comfort using the same setup, not maximum stretch.']:['Start at the lower dose and record technique, effort and recovery.','Add repetitions or a little duration when repeatable; change only one variable at a time.','Consolidate the new dose and compare with the initial baseline.'];
  const add=(week,day,kind,name,points,prescription,exercises)=>activities.push({id:`${id}:v1:w${week}:d${day}:${kind}`,week,day,kind,title:name,points,prescription,...(exercises?{exercises}:{}),signal:{title:name,action:kind==='workout'?'Open session':kind==='meal'?'Log meal':kind==='hydration'?'Log hydration':'Open check-in',evidence:'A saved record linked to this scheduled activity; repeated logs do not create additional points'}});
  for(let week=1;week<=weeks;week++){
   const phase=Math.min(2,Math.floor((week-1)*3/weeks));
   if(nutrition){
    for(let day=1;day<=7;day++){
     const practice=focus[(day-1)%focus.length];
     add(week,day,'meal',practice,25,`${practice}. Use foods you tolerate and your saved individual targets. Record the practice once for this day. ${progression[phase]} No additional points for eating more.`);
     add(week,day,'hydration','Comfortable hydration routine',25,'Use saved hydration guidance, thirst and activity context; avoid forced intake.');
    }
    add(week,7,'review',`${title}: weekly review`,50,`Review ${focus.join(', ').toLowerCase()}. ${progression[phase]}`);
   }else{
    const days=sessionsPerWeek===2?[1,4]:sessionsPerWeek===4?[1,2,4,6]:[1,3,5];
    days.forEach((day,index)=>{
     const ordered=[...focus.slice(index%focus.length),...focus.slice(0,index%focus.length)];
     const minutes=recovery?10+phase*5:mobility?8+phase*2:15+phase*5;
     const exercises=ordered.map(name=>{
      const cardio=/walk|cycl|row(ing)?$|swim|run|jog|elliptical|cardio|interval|marching|footwork/i.test(name)&&!/dumbbell|cable|supported row|band row|machine row|chest-supported|one-arm row/i.test(name);
      const skill=/landing|shuffle|direction|acceleration|build-up|medicine-ball|balance|stance|heel-to-toe|setup practice/i.test(name);
      return {name,sets:cardio||mobility||recovery?1:skill?2:phase===0?2:3,reps:cardio?`${minutes} min, easy conversational effort`:mobility?'5–8 slow comfortable repetitions':recovery?'3–5 min, comfortable effort':skill?'4–6 controlled repetitions with full reset':endurance?'15–20 controlled repetitions':category==='Strength'?'5–8':category==='Build Muscle'?'8–12':'8–10',restSeconds:category==='Strength'?150:skill?90:60};
     });
     const prescription=`${title}: ${ordered.join('; ')}. Warm up gently before the listed work. ${endurance?'Use a light load or easier variation; stop with 2–3 comfortable repetitions remaining. Begin below the listed range if needed. Rest longer when technique or breathing is not recovered. Complete one set of each movement before repeating the circuit; do not race the clock. ':''}${progression[phase]} ${strength?'Keep 2–3 repetitions in reserve on resistance movements; add the smallest practical load only after completing the repetition range. ':''}${category==='Performance'||category==='Sports'?'Technique and submaximal control come first; avoid all-out sprints or maximal jumps in this starter template. ':''}${category==='Lose Fat'?'Activity supports weight management but does not guarantee a specific weight change; coordinate nutrition separately. ':''}Stop or modify movements that cause pain. These are starting doses, not a required ceiling or a clinical rehabilitation prescription.`;
     add(week,day,'workout',`${title} · session ${index+1}`,100,prescription,exercises);
    });
    add(week,2,'recovery','Recovery check-in',25,'Record fatigue and movement comfort. Rest or reduce the next session if needed.');
    add(week,4,'technique',`${focus[0]} technique check`,25,`Review setup and comfortable execution for ${focus[0].toLowerCase()}; record one adjustment.`);
    add(week,6,'recovery','Easy movement or rest review',25,'Review recovery without a requirement to add training volume.');
    add(week,7,'review',`${title}: weekly review`,25,`Compare your recorded ${focus[0].toLowerCase()} practice, attendance and tolerance. ${progression[phase]}`);
   }
  }
  const totalLevels=activities.reduce((sum,a)=>sum+a.points,0)/100;
  const rewards=Array.from({length:totalLevels},(_,i)=>{
   const level=i+1,milestone=level%5===0,draw=crypto.createHash('sha256').update(`${id}:v1:${level}`).digest()[0];
   const asset=milestone?`${id}-milestone-${level}`:draw<153?'coins':draw<204?'bolts':draw<230?'sapphire':draw<248?'topaz':'ruby';
   return {id:`${id}:v1:level:${level}`,level,kind:milestone?'cosmetic':'currency',asset,amount:asset==='coins'?50:asset==='bolts'?5:1,name:milestone?`${title} · milestone ${level}`:asset,fulfillment:milestone?'design':'ready'};
  });
  return {id,version:1,title,category,goal:`${title}: develop consistency with ${focus.join(', ').toLowerCase()}.`,weeks,sessionsPerWeek,totalLevels,pointsPerLevel:100,status:'review',audience:'Adult program outline for coach review and adaptation to experience, available equipment and limitations.',equipment:nutrition?[]:[...new Set(focus.flatMap(name=>{const text=name.toLowerCase();return [text.includes("dumbbell")?"dumbbells":null,text.includes("band")?"resistance bands":null,/barbell|bench press|deadlift|back squat|paused squat/.test(text)?"barbell and appropriate rack/safeties":null,/machine|leg press|pulldown|cable/.test(text)?"gym machines/cables":null,/cycl/.test(text)?"bicycle or stationary bike":null,/swim|pool/.test(text)?"pool":null,/walk|run|jog|trail/.test(text)?"suitable walking/running route":null].filter(Boolean);} ))],progression,activities,dietaryPreferences:nutrition?['omnivore','vegetarian','vegan','pescatarian']:[],exclusions:[],nutritionPolicy,sources:nutrition?[sources[1]]:category==='Mobility'?[sources[2]]:endurance?['https://pubmed.ncbi.nlm.nih.gov/19204579/','https://doi.org/10.1249/MSS.0000000000003897',sources[0]]:[sources[0]],rewards};
 }));
 return definitions===presets?[...programs,...require('./powerlifting-programs.cjs')()]:programs;
};
if(require.main===module){const fs=require('node:fs'),path=require('node:path');const programs=module.exports();fs.writeFileSync(path.resolve(__dirname,'../lib/programs/catalog.expansion.json'),JSON.stringify(programs,null,2)+'\n');console.log(`Authored ${programs.length} review templates across ${Object.keys(presets).length} categories.`);}
