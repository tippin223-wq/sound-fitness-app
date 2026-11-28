/** Editorial targets in the common five-zone model, never measured heart rate or an RPE conversion. */
export function cardioEffortGuide(exercise:{name:string;reps:string;sets:number;restSeconds:number;tempo?:string}) {
 const text=`${exercise.name} ${exercise.reps}`;
 if(!/running|run\b|jog|walk|cycling|bike|rowing|elliptical|swimming|hiking/i.test(text)||/row\b.*(?:barbell|dumbbell)|walking lunge/i.test(text))return null;
 const intervals=/interval|repeat|sprint/i.test(text)||exercise.sets>1&&exercise.restSeconds>0;
 const zone=/sprint|all.out/i.test(text)?5:/threshold|hard effort/i.test(text)?4:/tempo|moderate effort/i.test(text)?3:/recovery|very easy/i.test(text)?1:2;
 return {zone,color:["#94a3b8","#38bdf8","#4ade80","#facc15","#fb923c","#f87171"][zone],
  pacing:intervals?"Pace: intervals · consistent pace per effort":"Pace: continuous · steady and even",
  explanation:`Target Zone ${zone} in a five-zone model (${40+zone*10}–${50+zone*10}% of maximum heart rate). This is a programming target, not a measured zone or a conversion from RPE. Use your individualized heart-rate zones if available.${zone===2?" Keep an easy pace that allows full sentences; slow down or walk as needed.":" Adjust pace to stay within your own target zone."}${intervals?" Recover easily between efforts; the zone applies to the work intervals.":" Maintain an even effort throughout; pace may change with hills or conditions."}`};
}
