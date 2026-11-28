const fs=require('node:fs'),path=require('node:path');
const sources=['https://pubmed.ncbi.nlm.nih.gov/38595233/','https://doi.org/10.1249/MSS.0000000000003897'];
const sessions={
 push:['Bench press','Dumbbell overhead press','Dumbbell lateral raise','Cable triceps pressdown'],
 pull:['Lat pulldown','Chest-supported dumbbell row','Dumbbell biceps curl','Cable reverse fly'],
 legs:['Back squat','Romanian deadlift','Seated leg curl','Standing calf raise'],
 upper:['Dumbbell bench press','Lat pulldown','Seated cable row','Dumbbell overhead press'],
 lower:['Back squat','Romanian deadlift','Reverse lunge','Standing calf raise'],
 full:['Goblet squat','Dumbbell bench press','Chest-supported dumbbell row','Dead bug'],
 full2:['Dumbbell Romanian deadlift','Dumbbell overhead press','Lat pulldown','Split squat'],
 push2:['Incline dumbbell press','Seated dumbbell overhead press','Dumbbell lateral raise','Cable triceps pressdown'],
 pull2:['Seated cable row','Lat pulldown','Dumbbell biceps curl','Cable reverse fly'],
 legs2:['Leg press','Hip thrust','Seated leg curl','Standing calf raise'],
 dp:['Dumbbell bench press','Dumbbell overhead press','Dumbbell lateral raise','Dumbbell triceps extension'],
 dpu:['One-arm dumbbell row','Chest-supported dumbbell row','Dumbbell biceps curl','Dumbbell reverse fly'],
 dl:['Goblet squat','Dumbbell Romanian deadlift','Reverse lunge','Standing calf raise'],
 plpush:['Bench press','Paused bench press','Dumbbell overhead press','Cable triceps pressdown'],
 plpull:['Chest-supported dumbbell row','Lat pulldown','Dumbbell biceps curl','Cable reverse fly'],
 pllegs:['Back squat','Deadlift','Split squat','Standing calf raise'],
 plupper:['Bench press','Dumbbell overhead press','Chest-supported dumbbell row','Lat pulldown'],
 pllower:['Back squat','Deadlift','Seated leg curl','Dead bug'],
 plfull:['Paused squat','Paused bench press','Seated cable row','Dead bug'],
 plfull2:['Paused deadlift','Bench press','Goblet squat','Lat pulldown'],
};
const definitions=[
 ['Build Muscle','Dumbbell Push Pull Legs Growth',8,['dp','dpu','dl'],5,6,'Intermediate',45],
 ['Build Muscle','Six-Day Push Pull Legs Hypertrophy',12,['push','pull','legs','push2','pull2','legs2'],8,7,'Advanced',45],
 ['Build Muscle','Upper Lower Full-Body Growth',10,['upper','lower','full'],5,6,'Intermediate',50],
 ['Build Muscle','Four-Day Mixed Hypertrophy',12,['upper','lower','full','full2'],7,7,'Intermediate',50],
 ['Strength','Barbell Push Pull Legs Strength',8,['push','pull','legs'],6,7,'Intermediate',55],
 ['Strength','Six-Day Push Pull Legs Strength Practice',8,['push','pull','legs','push2','pull2','legs2'],8,7,'Advanced',45],
 ['Strength','Upper Lower Full-Body Strength',8,['upper','lower','full'],6,7,'Intermediate',55],
 ['Strength','Four-Day Mixed Strength',10,['upper','lower','full','full2'],7,7,'Intermediate',55],
 ['General Fitness','Balanced Push Pull Legs',6,['push','pull','legs'],5,6,'Intermediate',40],
 ['General Fitness','Three-Day Mixed Fitness',6,['upper','lower','full'],4,6,'Intermediate',40],
 ['General Fitness','Four-Day Mixed Fitness',8,['upper','lower','full','full2'],5,6,'Intermediate',40],
 ['Muscular Endurance','Push Pull Legs Endurance',8,['push','pull','legs'],5,6,'Intermediate',40],
 ['Muscular Endurance','Upper Lower Full-Body Endurance',6,['upper','lower','full'],4,6,'Intermediate',40],
 ['Muscular Endurance','Four-Day Mixed Endurance',8,['upper','lower','full','full2'],6,7,'Intermediate',40],
 ['Powerlifting','Three-Lift Push Pull Legs',8,['plpush','plpull','pllegs'],7,7,'Intermediate',60],
 ['Powerlifting','Three-Lift Mixed Practice',8,['plupper','pllower','plfull'],6,7,'Intermediate',60],
 ['Powerlifting','Four-Day Mixed Powerlifting',10,['plupper','pllower','plfull','plfull2'],8,7,'Advanced',60],
];
function generate(){return definitions.map(([category,title,weeks,slots,difficulty,intensity,experience,sessionMinutes])=>{
 const id='studio-split-'+title.toLowerCase().replace(/[^a-z0-9]+/g,'-'),ppl=slots.some(s=>['push','dp','plpush'].includes(s));
 const split=ppl?'Push / Pull / Legs':'Mixed split';
 const trainingPhases=Array.from({length:Math.ceil(weeks/2)},(_,i)=>{const last=i===Math.ceil(weeks/2)-1;return {name:last?'Consolidate & recover':i===0?'Foundation':i===1?'Build capacity':'Develop control',startWeek:i*2+1,endWeek:Math.min(weeks,i*2+2),rpe:last?5:i===0?6:Math.min(intensity,7),focus:last?'Reduce sets and effort; compare controlled technique with the starting week.':i===0?'Establish repeatable technique and choose a comfortable starting load.':'Add repetitions within the range first; increase load slightly only after all sets are controlled. Hold or reduce load if recovery worsens.'};});
 const days=slots.length===6?[1,2,3,4,5,6]:slots.length===4?[1,2,4,6]:[1,3,5];
 const activities=[];
 for(let week=1;week<=weeks;week++){
  const phase=trainingPhases.find(p=>week>=p.startWeek&&week<=p.endWeek),reduced=phase.rpe===5;
  slots.forEach((slot,index)=>{
   const exercises=sessions[slot].map((name,exerciseIndex)=>{const main=/^(Back squat|Paused squat|Bench press|Paused bench press|Deadlift|Paused deadlift|Romanian deadlift|Dumbbell bench press|Goblet squat)$/.test(name);const strong=category==='Strength'||category==='Powerlifting';const baseline=slots.length===6?2:main&&strong?3:2;return {name,sets:reduced?Math.max(1,baseline-1):baseline+(phase.startWeek===3&&category==='Build Muscle'&&slots.length<6&&exerciseIndex<2?1:0),reps:/Dead bug/.test(name)?'6–10 per side':category==='Muscular Endurance'?'12–20':strong&&main?(phase.startWeek===1?'5–6':'3–5'):category==='Build Muscle'?'8–12':'8–12',restSeconds:strong&&main?180:category==='Muscular Endurance'?60:90,...(phase.startWeek>=5&&!reduced?{tempo:'Controlled lowering; no forced repetitions'}:{})};});
   const day=days[index],name=ppl?['Push','Pull','Legs'][index%3]:slot.includes('upper')||slot==='upper'?'Upper body':slot.includes('lower')||slot==='lower'?'Lower body':'Full body';
   const activityId=`${id}:v1:w${week}:d${day}:workout`;
   activities.push({id:activityId,week,day,title:`${name} · ${String.fromCharCode(65+index)}`,kind:'workout',points:100,prescription:`${sessionMinutes} minutes. ${phase.name}: target RPE ${phase.rpe}/10. ${phase.focus} Warm up before work sets and cool down afterward. Keep about 2–3 repetitions in reserve; use an easier variation or less load if needed. ${category==='Powerlifting'?'Use appropriate rack safeties and a spotter for bench work; no maximum attempts are prescribed.':''}`,signal:{title:name,action:'Open session',evidence:'A saved record for this scheduled workout; repeated logs do not create additional points'},exercises});
  });
 }
 const totalLevels=activities.length;
 return {id,version:1,title,category,goal:`${title}: ${category==='Muscular Endurance'?'build repeatable muscular effort':category==='Powerlifting'?'practice squat, bench press and deadlift below maximum effort':category==='Strength'?'build controlled strength':category==='Build Muscle'?'develop muscle through progressive resistance training':'build balanced training consistency'}.`,split,weeks,sessionsPerWeek:slots.length,totalLevels,pointsPerLevel:100,status:'review',audience:`${experience} adults with established exercise technique. Adapt to ability, equipment and recovery. ${slots.length===6?'Six-day practice is an advanced option, not a default recommendation.':''}`,experience,sessionMinutes,difficulty,intensity,bodyFocus:['Whole body'],equipment:slots.includes('dp')?['dumbbells','bench']:['barbell and plates','rack and safeties','bench','dumbbells','cable/pulldown machine',...(slots.some(s=>sessions[s].some(n=>/leg curl|Leg press/.test(n)))?['leg curl/press machines']:[])],trainingPhases,progression:trainingPhases.map(p=>p.focus),activities,dietaryPreferences:[],exclusions:[],nutritionPolicy:'Use saved individual nutrition goals.',sources,rewards:Array.from({length:totalLevels},(_,i)=>({id:`${id}:v1:level:${i+1}`,level:i+1,kind:'currency',asset:'coins',amount:50,name:'coins',fulfillment:'ready'}))};
 });}
module.exports=generate;
if(require.main===module){const programs=generate();fs.writeFileSync(path.resolve(__dirname,'../lib/programs/catalog.splits.json'),JSON.stringify(programs,null,2)+'\n');console.log(`Authored ${programs.length} split programs.`);}
