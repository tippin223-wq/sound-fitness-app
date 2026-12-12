import type {ExerciseCatalogItem} from '@/types';
import {domainCategories} from '../programs/programTaxonomy';

// Shared library entries: written instructions only, until matching media is available.
const drills:Array<[string,string,string,string]>=[
 ['Walking & Hiking','Brisk walking','Walking route','Walk continuously at a comfortable brisk pace; shorten the stride if needed.'],
 ['Walking & Hiking','Hill walking intervals','Hill or inclined treadmill','Alternate controlled uphill walking with easy flat walking or a gentle return.'],
 ['Running','Run / walk intervals','Running route','Alternate the prescribed easy running time with walking recovery.'],
 ['Running','Tempo running','Running route','Maintain an even, comfortably challenging pace for the prescribed time; avoid sprinting.'],
 ['Cycling','Cycling intervals','Bicycle or stationary bike','Alternate controlled harder pedalling with easy pedalling recovery.'],
 ['Cycling','Steady cycling','Bicycle or stationary bike','Keep a smooth continuous cadence and even effort for the prescribed duration.'],
 ['Swimming','Swimming intervals','Pool','Swim the prescribed lengths or time with easy recovery between repetitions. Use a familiar stroke.'],
 ['Swimming','Steady swimming','Pool','Swim continuously at a comfortable sustainable pace, resting when necessary.'],
 ['Rowing','Rowing intervals','Rowing machine','Alternate controlled rowing efforts with easy strokes. Drive with the legs before drawing the handle.'],
 ['Rowing','Steady rowing','Rowing machine','Use smooth leg drive and a relaxed recovery at an even sustainable pace.'],
 ['Mixed Cardio','Jump rope','Jump rope','Use small relaxed jumps and soft landings; stop and reset when coordination deteriorates.'],
 ['Mixed Cardio','Low-impact step touch','Clear floor space','Step sideways and bring the trailing foot in; alternate sides at an even comfortable pace.'],
 ['Mixed Cardio','Stair climbing','Safe stairs or stair machine','Climb at a controlled pace using the rail for balance when necessary.'],
 ['Sprinting','Sprint intervals','Clear running lane','Warm up first. Run the prescribed short distance at controlled speed, then walk and recover fully.'],
 ['Sprinting','A-march drill','Clear running lane','March with an upright trunk, lifting one knee at a time and placing the foot beneath the hips.'],
 ['Track','Track 100 m repeats','Marked track','Run each 100 m repetition at the prescribed effort with full walking recovery.'],
 ['Track','Track 400 m repeats','Marked track','Run one lap at an even controlled effort; take the prescribed recovery before repeating.'],
 ['Speed & Agility','Cone shuttle','Cones and clear floor space','Move between cones over the prescribed distance. Slow down before each controlled direction change.'],
 ['Speed & Agility','Lateral cone shuffle','Cones and clear floor space','Shuffle sideways between cones without crossing the feet. Keep turns controlled.'],
 ['Jump Higher','Countermovement jump','Clear nonslip floor','Dip into a shallow athletic stance, jump vertically, and land softly. Reset fully between jumps.'],
 ['Jump Higher','Standing broad jump','Clear nonslip floor','Jump forward from both feet and land softly with stable knees. Reset fully; prioritize control over distance.'],
 ['Explosive Power','Medicine ball chest pass','Medicine ball and suitable wall or partner','Brace the trunk and pass the ball forward from the chest. Reset before each repetition.'],
 ['Explosive Power','Medicine ball rotational throw','Medicine ball and suitable wall','Turn through the hips and trunk to throw sideways toward a suitable wall. Use a light ball and reset each repetition.'],
 ['Tennis','Tennis split-step and recover','Court or clear floor','Use a small split-step, move to one side and return to the starting position under control. Alternate sides.'],
 ['Tennis','Tennis baseline shuttle','Court','Move between two baseline markers with controlled turns and prescribed walking recovery.'],
 ['Basketball','Basketball defensive slides','Court or clear floor','Slide laterally in an athletic stance without crossing the feet. Keep changes of direction controlled.'],
 ['Basketball','Basketball dribble shuttle','Basketball and court','Dribble between markers at a controlled pace. Alternate hands where comfortable.'],
 ['Football','Football cone cuts','Cones and clear field','Run to a marker, decelerate, and change direction with a controlled plant. Build speed gradually.'],
 ['Football','Football backpedal to acceleration','Clear field','Backpedal a short distance, turn under control, then accelerate smoothly forward. Recover fully.'],
 ['Golf','Golf controlled swing practice','Golf club and safe practice area','Rehearse comfortable swings with balanced footwork. Keep the range controlled and stop if uncomfortable.'],
 ['Golf','Golf stance rotation drill','Clear floor space','Stand in a comfortable golf stance and rotate the trunk and hips gently while keeping balance.'],
 ['Volleyball','Volleyball approach footwork','Court or clear floor','Practice a controlled approach sequence and finish in a balanced stance; add only a small jump if comfortable.'],
 ['Volleyball','Volleyball lateral shuffle and reach','Court or clear floor','Shuffle to a marker, reach overhead comfortably, then return under control. Alternate sides.'],
 ['Pickleball','Pickleball kitchen-line shuffle','Court or clear floor','Shuffle along the kitchen line with small controlled steps, then recover to the center.'],
 ['Pickleball','Pickleball split-step and recover','Court or clear floor','Perform a small split-step, take controlled steps toward a marker, then recover. Alternate directions.'],
 ['Racquet Endurance','Racquet court shuttle intervals','Court and markers','Move between court markers at a sustainable pace with easy walking between prescribed intervals.'],
 ['Racquet Endurance','Racquet shadow footwork','Court or clear floor','Rehearse forward, lateral and backward footwork at a steady controlled effort without a ball.'],
];
export const cardioExerciseCategoryOrder=[...domainCategories.Cardio];
export const additionalCardioExercises:ExerciseCatalogItem[]=drills.map(([category,name,equipment,cue])=>({
 id:`cardio-${name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/-$/,'')}`,
 name,librarySection:'Cardio',body:'Full Body',muscles:'Legs • Core • Cardiovascular',pattern:'Conditioning',goal:'Conditioning',equipment,level:'Beginner',image:'',cue,
}));
const namedCategories=new Map(drills.map(([category,name])=>[name.toLowerCase(),category]));
export function cardioExerciseCategory(entry:{id:string;name:string}){
 const named=namedCategories.get(entry.name.toLowerCase());if(named)return named;
 const text=`${entry.id} ${entry.name}`.toLowerCase();
 if(/sprint|acceleration/.test(text))return 'Sprinting';
 if(/shuffle|agility|shuttle/.test(text))return 'Speed & Agility';
 if(/run|jog/.test(text))return 'Running';
 if(/cycl|bike/.test(text))return 'Cycling';
 if(/swim|pool/.test(text))return 'Swimming';
 if(/row/.test(text))return 'Rowing';
 if(/walk|hik/.test(text))return 'Walking & Hiking';
 return 'Mixed Cardio';
}
