export const progressionExplanations:Record<string,string>={
 "Add Hold Time":"When a stretch feels comfortable, add 5 seconds to its hold within the prescribed range. For example, move from 20 to 25 seconds. Keep the same number of reps.",
 "Add Reps":"For repeated movements, add one slow rep per set within the prescribed range. For example, move from 6 to 7 reps per side. Keep the same hold time.",
 "Maintain":"Keep the prescribed times and reps. Focus on comfort and control each session.",
 "Add Reps First":"Prioritize increasing repetitions at the same weight within the exercise’s prescribed range. Review technique, effort and recovery before progressing further.",
 "Add Weight First":"Prioritize the smallest practical weight increase once the prescribed repetitions are repeatable at the intended effort. If effort or technique worsens, hold the load instead.",
 "Double Progression":"Use both reps and weight in sequence: build repetitions within the prescribed range at the same weight. Once all sets reach the top of that range with controlled technique and the intended effort, increase weight slightly and return toward the lower end. This does not mean increasing both on every workout.",
 "Coach Controlled":"Requires paid coaching credits and is currently unavailable. Your coach would decide when repetitions or weight should change. Selecting this preference does not lock your workout controls or send a message to a coach.",
};
export const progressionStatus="Saved as your plan’s progression preference. These selections do not currently trigger automatic RPE-based weight or rep adjustments.";
export const guardrailExplanations:Record<string,string>={
 none:"No guardrail reminders are added to the scheduled workouts. You can still follow the exercise instructions and your existing readiness preferences.",
 technique:"Adds a workout reminder to hold or reduce the load when technique changes. It does not automatically change the weight or judge your form.",
 range:"Adds a reminder to use a comfortable, controlled range and modify painful movements. It does not set a joint-angle limit or automatically replace an exercise.",
 care:"Adds a reminder to follow the care areas and adjustments recorded in Profile. This card itself does not create a new restriction or change your readiness settings.",
 recovery:"Adds a reminder to review fatigue and recovery before increasing training load. It does not automatically reduce sets, reschedule a workout or create a deload.",
};
export const guardrailStatus="Selected guardrail reminders are included as instructions in the workouts when you save this plan.";
