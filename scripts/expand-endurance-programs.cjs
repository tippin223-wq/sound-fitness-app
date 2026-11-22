const fs=require('node:fs'),path=require('node:path');
const expand=require('./expand-shared-programs.cjs');
const outlines=`
Bodyweight Endurance Foundations|6|2|Chair squat;Incline push-up;Glute bridge;Standing calf raise
Resistance-Band Endurance Circuit|8|3|Band squat;Band chest press;Band row;Band lateral walk
Dumbbell Full-Body Endurance|8|3|Dumbbell goblet squat;Dumbbell floor press;Chest-supported dumbbell row;Dumbbell Romanian deadlift
Machine Endurance Rotation|10|3|Leg press machine;Chest press machine;Seated row machine;Seated leg curl machine
Upper-Body Endurance Balance|6|2|Band chest press;Seated cable row;Dumbbell lateral raise;Cable triceps pressdown
Lower-Body Endurance Builder|8|2|Low step-up;Bodyweight split squat;Glute bridge;Seated calf raise
Core Endurance & Control|4|3|Dead bug heel tap;Bird dog;Standing band Pallof press;Bent-knee side-lying hip raise
Twenty-Minute Resistance Circuit|4|2|Sit-to-stand;Wall push-up;Standing band row;Standing hip abduction`;
const programs=expand({'Muscular Endurance':outlines});
const durations=[25,30,40,45,30,35,20,20];
const equipment=[['bodyweight','stable chair or bench'],['resistance bands','secure band anchor'],['dumbbells','bench'],['gym machines/cables'],['resistance bands','gym machines/cables','dumbbells'],['bodyweight','low stable step','bench'],['bodyweight','resistance bands','secure band anchor'],['bodyweight','stable chair','resistance bands','secure band anchor']];
programs.forEach((p,i)=>{p.sessionMinutes=durations[i];p.equipment=equipment[i];p.experience=i===0||i===7?'Beginner':'Intermediate';p.audience=i===0||i===7?'Adults starting resistance training; use supported variations and a comfortable range.':'Adults with basic resistance-exercise familiarity; adapt loads, variations and rest to current ability.';p.progression=['Weeks 1–2: two rounds at a comfortable load; build repeatable technique before adding repetitions.','Middle weeks: add repetitions within the range; add a third round only if recovery remains comfortable.','Final weeks: consolidate up to three rounds; change one variable at a time and compare repeatable work with your starting dose.'];});
fs.writeFileSync(path.resolve(__dirname,'../lib/programs/catalog.endurance.json'),JSON.stringify(programs,null,2)+'\n');
console.log(`Authored ${programs.length} distinct muscular endurance programs.`);
