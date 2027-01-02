import type { SharedProgram, ProgramActivity } from "./types";
import { addWorkoutSlot } from "./workoutSlots";

export function canAddMuscleBuildingE(program: SharedProgram) {
  if (program.id !== "muscle-building" || program.sessionsPerWeek !== 4)
    return false;
  for (let week = 1; week <= program.weeks; week++) {
    const workouts = program.activities.filter(
      (a) => a.kind === "workout" && a.week === week,
    );
    if (workouts.length !== 4 || workouts.some((a) => a.day === 7))
      return false;
  }
  return true;
}

/** Append after D, keeping the original four activity IDs and their edits intact. */
export function addMuscleBuildingE(program: SharedProgram): SharedProgram {
  if (!canAddMuscleBuildingE(program)) return program;
  const next = addWorkoutSlot(program, "muscle-building-core");
  const activities = next.activities.map((a): ProgramActivity => {
    if (!a.id.startsWith("user-workout-muscle-building-core-w")) return a;
    return {
      ...a,
      title: "Core and glutes",
      prescription:
        "Two controlled sets per exercise. Switch sides on each carry.",
      signal: {
        title: "Core stability",
        action: "Keep your hips level throughout each set.",
        evidence: "Record time per side and controlled reps.",
      },
      exercises: [
        {
          name: "Suitcase Carry",
          sets: 2,
          reps: "20–30 sec per side",
          restSeconds: 60,
        },
        {
          name: "Glute Bridge March",
          sets: 2,
          reps: "8–10 per side",
          restSeconds: 45,
        },
        { name: "Plank", sets: 2, reps: "20–30 sec", restSeconds: 45 },
      ],
    };
  });
  return { ...next, activities };
}
