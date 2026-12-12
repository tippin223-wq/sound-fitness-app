/** Target-entry bounds in pounds; these are UI limits, not recommended lifting loads. */
export function exerciseWeightLimit(name:string):number{
 const text=name.toLowerCase().replace(/[-_]/g,' ');
 if(/dumbbell|kettlebell|goblet|bulgarian|split squat|single leg|single arm|one arm|machine|cable|band/.test(text))return 200;
 if(/deadlift/.test(text))return /romanian|stiff leg/.test(text)?600:900;
 if(/squat/.test(text))return /overhead/.test(text)?300:/front/.test(text)?600:800;
 if(/bench\s*press|barbell chest press/.test(text))return /incline/.test(text)?400:500;
 return 200;
}
