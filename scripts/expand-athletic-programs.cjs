const fs=require('node:fs'),path=require('node:path');
const definitions=[
 ['jump-landing-foundations','Jump & Landing Foundations','Jump Higher',6,3],
 ['vertical-jump-development','Vertical Jump Development','Jump Higher',8,5],
 ['short-sprint-foundations','Short Sprint Foundations','Sprinting',4,4],
 ['acceleration-repeat-quality','Acceleration & Repeat Quality','Sprinting',6,5],
 ['track-lap-foundations','Track Lap Foundations','Track',4,3],
 ['track-800m-preparation','Track 800 m Preparation','Track',8,5],
];
const sources=['https://www.nsca.com/education/articles/kinetic-select/plyometric-exercises/','https://worldathletics.org/personal-best/performance/be-active-track-for-beginners','https://worldathletics.org/personal-best/performance/speed-training-endurance-runners-benefits-limits'];
function generate(){return definitions.map(([slug,title,category,weeks,difficulty])=>{
 const id=`studio-athletic-${slug}`,activities=[],trainingPhases=[];
 for(let startWeek=1;startWeek<=weeks;startWeek+=2){const closing=startWeek>weeks-2&&weeks>=6;trainingPhases.push({name:startWeek===1?'Technique & foundation':closing?'Consolidate quality':'Build repeatable quality',startWeek,endWeek:Math.min(weeks,startWeek+1),rpe:startWeek===1?3:closing?4:5,focus:'Progress only when every repetition stays controlled. Keep sessions on non-consecutive days; repeat or shorten the previous dose when needed.'});}
 for(let week=1;week<=weeks;week++)for(const [slot,day] of [1,4].entries()){
  const phase=trainingPhases.find(p=>week>=p.startWeek&&week<=p.endWeek),step=phase===trainingPhases.at(-1)&&weeks>=6?0:Math.min(1,Math.floor((week-1)/2));
  let exercises;
  if(category==='Jump Higher')exercises=[{name:'Low landing practice',sets:2,reps:'3 controlled resets',restSeconds:60},{name:'Low vertical jump',sets:3+step,reps:slot===0?'3 quality jumps, reset each rep':'2 quality jumps, reset each rep',restSeconds:120},{name:slot===0?'Bodyweight squat':'Glute bridge',sets:2,reps:'8–10 controlled repetitions',restSeconds:60},{name:'Standing calf raise',sets:2,reps:'10–12',restSeconds:60}];
  else if(category==='Sprinting')exercises=[{name:'Marching drill',sets:2,reps:'20 m controlled march',restSeconds:45},{name:'Controlled sprint acceleration',sets:4+step,reps:`${slot===0?20:30} m, smooth controlled acceleration`,restSeconds:120,tempo:'Walk back between repetitions; recover fully. Fast and relaxed, not an all-out test.'},{name:'Split squat',sets:2,reps:'6–8 per side',restSeconds:75},{name:'Dead bug',sets:2,reps:'6 per side',restSeconds:45}];
  else exercises=[{name:slug==='track-800m-preparation'?'Track tempo running intervals':'Track easy running intervals',sets:slot===0?4+step:3+step,reps:`${slot===0?200:400} m at ${slug==='track-800m-preparation'?'controlled moderate':'easy conversational'} effort`,restSeconds:slot===0?120:180,tempo:'Walk or jog easily during recovery. Keep the same controlled effort each repetition; record lap times without racing.'},{name:'Brisk walking',sets:1,reps:'5 min easy recovery walk',restSeconds:0}];
  const label=`${title} · Workout ${slot===0?'A':'B'}`;
  activities.push({id:`${id}:v1:w${week}:d${day}:workout`,week,day,kind:'workout',title:label,points:100,prescription:`${phase.name} · target RPE ${phase.rpe}/10. Warm up with easy movement and relevant technique drills before these working exercises. ${phase.focus} Stop or modify painful movements; finish with easy movement and gentle mobility.`,exercises,signal:{title:label,action:'Open session',evidence:'A saved record linked to this scheduled activity; repeated logs do not create additional points'}});
 }
 const totalLevels=activities.length;
 return {id,version:1,title,category,goal:category==='Jump Higher'?'Improve vertical jump quality and height':category==='Sprinting'?'Improve controlled acceleration and repeat-effort speed':'Develop track-specific pacing and distance consistency',weeks,sessionsPerWeek:2,totalLevels,pointsPerLevel:100,status:'review',audience:category==='Jump Higher'?'Adults comfortable with low-impact landing practice':'Adults with a comfortable running base',experience:'Beginner',sessionMinutes:30,difficulty,intensity:difficulty,bodyFocus:['Whole body','Legs'],equipment:['Bodyweight',...(category==='Track'?['Track']:[])],trainingPhases,progression:trainingPhases.map(p=>p.focus),activities,dietaryPreferences:[],exclusions:['Modify or avoid impact work when it is painful or incompatible with current readiness.'],nutritionPolicy:'General training only; nutrition planning is separate.',sources,rewards:Array.from({length:totalLevels},(_,index)=>({id:`${id}:v1:level:${index+1}`,level:index+1,kind:(index+1)%5===0?'cosmetic':'currency',asset:(index+1)%5===0?`${id}-milestone-${index+1}`:'coins',amount:(index+1)%5===0?1:50,name:(index+1)%5===0?'Training milestone':'coins',fulfillment:(index+1)%5===0?'design':'ready'}))};
});}
module.exports=generate;
if(require.main===module){const programs=generate();fs.writeFileSync(path.resolve(__dirname,'../lib/programs/catalog.athletic.json'),JSON.stringify(programs,null,2)+'\n');console.log(`Wrote ${programs.length} athletic program previews.`);}
