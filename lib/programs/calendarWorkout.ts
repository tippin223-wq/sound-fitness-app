import {exercisePhoto, preferredDemoVariation} from "../training/exercisePhotos";
import type {ProgramExerciseChoice} from "./exerciseChoices";
import type {ExerciseReference} from "./exerciseReferences";
import {sessionExerciseRows, type SessionExerciseEdits} from "./sessionExercises";
import type {ProgramActivity} from "./types";

export type CalendarWorkoutData = {
  references: Record<string,ExerciseReference | null>;
  sessionExercises: SessionExerciseEdits;
  exerciseChoices: Record<string,ProgramExerciseChoice>;
  cover: string;
};

export function calendarWorkout(items: ProgramActivity[], data: CalendarWorkoutData) {
  const workouts = items.filter(item => item.kind === "workout");
  if (!workouts.length) return;
  for (const workout of workouts) {
    // Only the main session uses the bare activity ID. Preparation has separate edits.
    const rows = sessionExerciseRows(workout.exercises ?? [], data.sessionExercises[workout.id]);
    for (const {exercise, originalIndex} of rows) {
      const original = originalIndex === null ? undefined : workout.exercises?.[originalIndex];
      const reference = data.references[exercise.name] ?? (original && data.references[original.name]);
      const choice = exercise.exerciseChoice ?? data.exerciseChoices[exercise.name];
      const variation = preferredDemoVariation(reference?.variations ?? [], exercise.semanticModifierIds, choice?.variationId);
      const libraryId = "libraryId" in exercise && typeof exercise.libraryId === "string" ? exercise.libraryId : undefined;
      const src = exercisePhoto(variation?.id ?? choice?.variationId) ?? variation?.image ??
        exercisePhoto(choice?.libraryId ?? libraryId) ?? (!choice ? reference?.image : undefined);
      if (src) return {src, name: choice?.variationName || variation?.name || exercise.name};
    }
  }
  return {src: data.cover, name: workouts[0].title};
}
