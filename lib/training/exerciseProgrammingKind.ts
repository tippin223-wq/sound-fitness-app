export type ExerciseProgrammingKind='strength'|'cardio'|'mobility'|'recovery';
export function exerciseProgrammingKind(exercise:{name:string;exerciseType?:ExerciseProgrammingKind;intervals?:unknown[]}):ExerciseProgrammingKind{
 if(exercise.exerciseType)return exercise.exerciseType;
 const name=exercise.name.toLowerCase();
 if(/lunge|squat|deadlift|bench.press|chest.press|shoulder.press|overhead.press|push.?up|pull.?up|curl|triceps|dumbbell|barbell|kettlebell|goblet|farmer|carry|band.*walk|bent.over.row|upright.row|seated.row|cable.row|plank/i.test(name))return 'strength';
 if(/foam.roll|compression|ice.pack|leg.elevation|self.massage|relaxed.breath/i.test(name))return 'recovery';
 if(/stretch|mobility|cat.cow|ankle.circle/i.test(name))return 'mobility';
 if(/walk|run|jog|hik|swim|cycl|bike|rowing|elliptical|sprint|shuttle|footwork|acceleration|dribbl|track \d|easy.row|steady.row/i.test(name))return 'cardio';
 return exercise.intervals?.length?'cardio':'strength';
}
