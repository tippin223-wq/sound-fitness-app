// Original training outlines. Sources inform general principles, not endorsement
// of these specific schedules. Keep immutable IDs/versions when regenerating.
const sources=['https://doi.org/10.1249/MSS.0000000000003897','https://www.powerlifting.sport/about-ipf/disciplines'];
const definitions=[
 {title:'Two-Day Powerlifting Foundations',weeks:8,days:[1,4],difficulty:4,intensity:4,minutes:55,experience:'Beginner',reps:[5,4,3],sessions:[['Back squat','Bench press','Supported row','Dead bug'],['Deadlift','Paused bench press','Split squat','Lat pulldown']]},
 {title:'Three-Day Novice Powerlifting',weeks:10,days:[1,3,5],difficulty:5,intensity:5,minutes:60,experience:'Beginner',reps:[5,4,3],sessions:[['Back squat','Bench press','Supported row'],['Deadlift','Overhead press','Lat pulldown'],['Paused squat','Paused bench press','Romanian deadlift']]},
 {title:'Four-Day Upper / Lower Powerlifting',weeks:12,days:[1,2,4,5],difficulty:7,intensity:7,minutes:65,experience:'Intermediate',reps:[5,4,3],sessions:[['Back squat','Romanian deadlift','Dead bug'],['Bench press','Supported row','Triceps pressdown'],['Deadlift','Paused squat','Seated leg curl'],['Paused bench press','Overhead press','Lat pulldown']]},
 {title:'Squat-Priority Powerlifting',weeks:8,days:[1,3,5],difficulty:7,intensity:7,minutes:65,experience:'Intermediate',reps:[5,4,3],sessions:[['Back squat','Bench press','Supported row'],['Deadlift','Paused bench press','Seated leg curl'],['Paused squat','Romanian deadlift','Bench press']]},
 {title:'Bench-Priority Powerlifting',weeks:8,days:[1,2,4,6],difficulty:7,intensity:7,minutes:60,experience:'Intermediate',reps:[5,4,3],sessions:[['Bench press','Back squat','Supported row'],['Deadlift','Lat pulldown','Dead bug'],['Paused bench press','Triceps pressdown','Supported row'],['Bench press','Paused squat','Seated leg curl']]},
 {title:'Deadlift-Priority Powerlifting',weeks:8,days:[1,3,6],difficulty:7,intensity:7,minutes:65,experience:'Intermediate',reps:[4,3,2],sessions:[['Deadlift','Bench press','Supported row'],['Back squat','Paused bench press','Lat pulldown'],['Paused deadlift','Paused squat','Bench press']]},
 {title:'Powerlifting Technique Reset',weeks:4,days:[1,4],difficulty:3,intensity:3,minutes:45,experience:'Intermediate',reps:[4,3,3],sessions:[['Paused squat','Bench press','Supported row'],['Deadlift','Paused bench press','Dead bug']]},
 {title:'Powerlifting Volume Base',weeks:12,days:[1,2,4,6],difficulty:6,intensity:6,minutes:70,experience:'Intermediate',reps:[6,5,4],sessions:[['Back squat','Bench press','Supported row'],['Deadlift','Overhead press','Lat pulldown'],['Paused squat','Paused bench press','Seated leg curl'],['Bench press','Romanian deadlift','Triceps pressdown']]},
 {title:'Powerlifting Strength Consolidation',weeks:6,days:[1,3,5],difficulty:8,intensity:8,minutes:70,experience:'Intermediate',reps:[4,3,2],sessions:[['Back squat','Bench press','Supported row'],['Deadlift','Paused bench press','Lat pulldown'],['Paused squat','Bench press','Romanian deadlift']]},
];
const slug=text=>text.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
module.exports=function powerliftingPrograms(){return definitions.map(def=>{
 const id=`studio-powerlifting-${slug(def.title)}`,activities=[];
 const technique=def.title.includes('Technique Reset');
 const progression=[
  `Foundation: ${technique?'two':'two to three'} controlled sets on the main lifts at ${def.reps[0]} reps; establish repeatable setup and leave ${def.experience==='Beginner'||technique?'3':'2–3'} repetitions in reserve.`,
  `Build: use ${def.reps[1]} reps on main lifts. Add the smallest practical load only after all work sets are controlled; hold or reduce the load when needed. Every fourth week reduces sets.`,
  `Consolidate: main lifts use ${def.reps[2]} reps with fewer sets in the final week. Compare controlled submaximal work with the starting week; no maximum attempt is required.`,
 ];
 const add=(week,day,kind,title,points,prescription,exercises)=>activities.push({id:`${id}:v1:w${week}:d${day}:${kind}`,week,day,kind,title,points,prescription,...(exercises?{exercises}:{}),signal:{title,action:kind==='workout'?'Open session':'Open check-in',evidence:'A saved record linked to this scheduled activity; repeated logs do not create additional points'}});
 for(let week=1;week<=def.weeks;week++){
  const phase=Math.min(2,Math.floor((week-1)*3/def.weeks));
  const reduced=week%4===0||week===def.weeks;
  def.days.forEach((day,index)=>{
   const exercises=def.sessions[index].map(name=>{
    const main=/^(Back squat|Paused squat|Bench press|Paused bench press|Deadlift|Paused deadlift)$/.test(name);
    const sets=main?(technique?2:phase===0?2:3):2;
    return {name,sets:reduced?Math.max(1,sets-1):sets,reps:main?String(def.reps[phase]):name==='Dead bug'?'6 per side':'8–10',restSeconds:main?180:90};
   });
   const title=`${def.title} · session ${index+1}`;
   add(week,day,'workout',title,100,`${def.minutes} minutes. ${progression[phase]} ${reduced?'Reduced-volume week: one fewer set per exercise; use an easier load if needed. ':''}Warm up with progressively loaded practice sets. ${technique?'Pause briefly in a comfortable position without losing bracing. Keep effort easy throughout. ':''}Use rack safeties and an appropriate spotter for squat and bench work. Stop or modify painful movements. These are training sessions, not competition attempts.`,exercises);
  });
  add(week,7,'review',`${def.title}: weekly review`,100,'Review lift technique, completed sets and recovery. Keep the same load or reduce it when repetitions slow markedly or technique changes. Record comfortable submaximal progress; testing a maximum is optional and outside this outline.');
 }
 const totalLevels=activities.reduce((sum,a)=>sum+a.points,0)/100;
 return {id,version:1,title:def.title,category:'Powerlifting',goal:`Practice squat, bench press and deadlift with ${def.title.toLowerCase()}.`,weeks:def.weeks,sessionsPerWeek:def.days.length,totalLevels,pointsPerLevel:100,status:'review',audience:def.experience==='Beginner'?'Adults with basic barbell instruction, starting structured powerlifting practice.':'Adults with established squat, bench press and deadlift technique; adjust to individual ability and recovery.',equipment:['barbell and plates','squat rack with safeties','bench','dumbbells','cable or pulldown machine',...(def.sessions.flat().includes('Seated leg curl')?['seated leg curl machine']:[])],experience:def.experience,sessionMinutes:def.minutes,difficulty:def.difficulty,intensity:def.intensity,bodyFocus:['Whole body'],progression,activities,dietaryPreferences:[],exclusions:[],nutritionPolicy:'Coordinate nutrition with saved individual goals; this training outline does not prescribe dietary changes.',sources,rewards:Array.from({length:totalLevels},(_,index)=>{const level=index+1,milestone=level%5===0;return {id:`${id}:v1:level:${level}`,level,kind:milestone?'cosmetic':'currency',asset:milestone?`${id}-milestone-${level}`:'coins',amount:milestone?1:50,name:milestone?`${def.title} · milestone ${level}`:'coins',fulfillment:milestone?'design':'ready'};})};
 });};
