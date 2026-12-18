"use client";

import {useSearchParams} from "next/navigation";
import ExerciseDemo from "@/components/dashboard/ExerciseDemo";
import {exercisePhoto} from "@/lib/training/exercisePhotos";
import {CORE_MOVEMENT_PATTERN_CARD_DEFINITIONS,getCoreMovementPatternSemanticVariations} from "@/lib/training/coreMovementPatternCards";
import { Suspense, useState } from "react";
import {
  readWorkoutBuilderSelectedExercises,
  writeWorkoutBuilderSelectedExercises,
} from "@/lib/localData/workoutBuilderData";
import { ROUTES } from "@/lib/routes";
import { getExerciseCatalogWithLegacyFallback } from "@/lib/training/normalizedExerciseCatalog";
import type { ExerciseCatalogItem } from "@/types";

const demoExercises: ExerciseCatalogItem[] = getExerciseCatalogWithLegacyFallback();

export default function BuilderExerciseDemoPage() {
  return <Suspense><DemoBrowser/></Suspense>;
}

function DemoBrowser() {
  const params = useSearchParams();
  const [selectedId, setSelectedId] = useState(params.get("id"));
  const [builderStatus, setBuilderStatus] = useState("");
  const selectedExercise = demoExercises.find(item=>item.id===selectedId) || demoExercises[0];
  const pattern = CORE_MOVEMENT_PATTERN_CARD_DEFINITIONS.find(item=>item.id===selectedExercise?.id);
  const variation = pattern && selectedId===params.get("id")
    ? getCoreMovementPatternSemanticVariations(pattern.id).find(item=>item.id===params.get("variation"))
    : undefined;
  const selected = variation?.name || selectedExercise?.name;
  const equipment = variation?.allowedApparatusIds?.map(id=>
    id.replace(/^apparatus:/,"").replaceAll("-"," ").replace(/^./,letter=>letter.toUpperCase())
  ).join(" / ") || selectedExercise.equipment;
  const specific = exercisePhoto(variation?.id);
  const image = specific || selectedExercise?.image;

  function addSelectedExerciseToBuilder() {
    if (!selectedExercise) return;

    const existingExercises = readWorkoutBuilderSelectedExercises();
    const alreadySelected = existingExercises.some(
      (exercise) => exercise.name === selectedExercise.name,
    );

    if (alreadySelected) {
      setBuilderStatus(`${selectedExercise.name} is already in Workout Builder.`);
      return;
    }

    writeWorkoutBuilderSelectedExercises([
      ...existingExercises.map((exercise) => ({
        id: exercise.id,
        name: exercise.name,
        body: exercise.body,
        muscles: "",
        pattern: exercise.pattern,
        goal: exercise.goal,
        equipment: exercise.equipment,
        level: "",
        image: "",
        cue: "",
      })),
      selectedExercise,
    ]);
    setBuilderStatus(`${selectedExercise.name} added to Workout Builder.`);
  }

  return (
    <main className="builderDemoPage">
      <section className="hero">
        <div>
          <p className="eyebrow">Workout Builder</p>
          <h1>Exercise Demo</h1>
          <p>
            Preview exercises before adding them to a workout. Use demos to
            coach form and structure your program.
          </p>
        </div>

        <div className="quickCard">
          <h2>{selected}</h2>
          <p>
            {selectedExercise
              ? `${selectedExercise.pattern} · ${equipment}`
              : "Movement demo, cues, mistakes, and programming notes."}
          </p>
        </div>
      </section>

      <section className="layout">
        <aside className="exerciseList">
          <h2>Exercises</h2>

          {demoExercises.map((ex) => (
            <button
              key={ex.id}
              onClick={() => {setSelectedId(ex.id);setBuilderStatus("");}}
              className={selectedExercise.id === ex.id ? "active" : ""}
            >
              {ex.name}
            </button>
          ))}
        </aside>

        <section className="demoPanel">
          {image && <ExerciseDemo key={image} image={image} name={specific ? selected : selectedExercise.name}
            base={Boolean(variation && !specific)}/>}

          <div className="infoGrid">
            <div className="card">
              <h3>Coach Cues</h3>
              <ul>
                <li>{selectedExercise?.cue || "Stay controlled"}</li>
              </ul>
            </div>
            <div className="card">
              <h3>Equipment</h3>
              <p>{equipment}</p>
            </div>
          </div>

          <div className="actions">
            <button type="button" onClick={addSelectedExerciseToBuilder}>
              Add {selectedExercise.name} to Builder
            </button>
            <a href={ROUTES.workoutBuilder.home}>Back to Builder</a>
          </div>

          {builderStatus && <p className="status">{builderStatus}</p>}
        </section>
      </section>

      <style>{`
        .builderDemoPage {
          min-height: 100vh;
          padding: 28px;
          color: #f8fafc;
          background:
            radial-gradient(circle at top left, rgba(37,99,235,.25), transparent 34%),
            radial-gradient(circle at top right, rgba(249,115,22,.18), transparent 30%),
            #070707;
          font-family: Inter, system-ui, sans-serif;
        }

        .hero {
          display: grid;
          grid-template-columns: 1fr 300px;
          gap: 20px;
          margin-bottom: 20px;
        }

        .eyebrow {
          color: #60a5fa;
          font-size: 12px;
          text-transform: uppercase;
          letter-spacing: .16em;
          font-weight: 900;
        }

        h1 {
          font-size: clamp(40px, 7vw, 70px);
          margin: 10px 0;
        }

        .quickCard,
        .exerciseList,
        .demoPanel,
        .card {
          background: rgba(15,23,42,.75);
          border-radius: 20px;
          padding: 20px;
        }

        .layout {
          display: grid;
          grid-template-columns: 260px 1fr;
          gap: 20px;
        }

        .exerciseList button {
          display: block;
          width: 100%;
          margin-top: 8px;
          padding: 12px;
          border-radius: 12px;
          background: rgba(255,255,255,.05);
          border: none;
          color: white;
          cursor: pointer;
        }

        .exerciseList button.active {
          background: linear-gradient(135deg,#2563eb,#f97316);
        }

        .exerciseList {max-height: 68dvh; overflow-y:auto}
        .demoPanel {min-width:0}
        .infoGrid {
          display: grid;
          grid-template-columns: repeat(2,1fr);
          gap: 12px;
        }

        .actions {
          margin-top: 20px;
          display: flex;
          gap: 10px;
        }

        .actions a,
        .actions button {
          padding: 12px 16px;
          border-radius: 12px;
          text-decoration: none;
          font-weight: 900;
          color: white;
          border: 0;
          background: linear-gradient(135deg,#2563eb,#f97316);
          cursor: pointer;
          font: inherit;
        }

        .status {
          color: #bfdbfe;
          font-weight: 800;
          margin-top: 14px;
        }

        @media (max-width: 900px) {
          .builderDemoPage {padding:12px}
          .demoPanel {grid-row:1}
          .exerciseList {max-height:38dvh}
          .hero,
          .layout,
          .infoGrid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </main>
  );
}
