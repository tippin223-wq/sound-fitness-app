"use client";

import { useId, type CSSProperties } from "react";
import { Info } from "lucide-react";
import { compositionReference, compositionDefaultParameters } from "@/lib/compositionReference";
import GoalScheduleDial from "@/components/dashboard/GoalScheduleDial";
import styles from "./ProfileCompositionMetrics.module.css";

type CompositionField = "currentWeight" | "muscleMass" | "bodyFat";

function CompositionMetric({ label, unit, value, max, color, estimated, calculation, source, onChange, onUseDefault }: {
  label: string; unit: string; value: string; max: number; color: string; estimated?: boolean; calculation?: string; source?: string; onChange: (value: string) => void; onUseDefault?: () => void;
}) {
  const infoId = useId();
  return <div className={styles.metric} style={{ "--goal-dial-color": color } as CSSProperties}>
    <GoalScheduleDial openArc inlineUnit={unit === "%"} label={label} labelContent={<><span className={styles.metricTitle}>{label}{estimated && <button type="button" className={styles.info} popoverTarget={infoId} aria-label={`How ${label.toLowerCase()} is calculated`}><Info size={14} aria-hidden="true" /></button>}</span>{estimated && <small className={styles.defaultNote}>Calculated from default value</small>}</>} unit={unit} value={value} min={0} max={Math.max(max, Number(value) || 0)} step={0.5} onChange={next => onChange(String(Math.max(0.5, Number(next))))} />
    {!estimated && onUseDefault && <button type="button" className={styles.useDefault} onClick={onUseDefault} aria-label={`Use default ${label.toLowerCase()} value`}>(use default value)</button>}
    {estimated && <div id={infoId} popover="auto" className={styles.calculationPopup}>
      <h3>{label} calculation</h3><p>{calculation}</p><p>This is an average-based starting reference, not a measurement. Adjust the dial if you know your value. Goals keeps a note when projections started from a default.</p>
      {source && <a href={source} target="_blank" rel="noreferrer">Reference study</a>}
      <button type="button" popoverTarget={infoId} popoverTargetAction="hide">Close</button>
    </div>}
  </div>;
}

export default function ProfileCompositionMetrics({ currentWeight, muscleMass, bodyFat, unit, gender, onChange }: {
  currentWeight: string; muscleMass: string; bodyFat: string; unit: "kg" | "lb";
  gender?: string; onChange: (field: CompositionField, value: string) => void;
}) {
  const reference = compositionReference({currentWeight, muscleMass, bodyFat, unit, gender});
  const parameters = compositionDefaultParameters(gender);
  const muscleCalculation = Number(currentWeight) > 0
    ? `Current weight (${currentWeight} ${unit}) × the default muscle fraction (${Number((parameters.muscleRatio * 100).toFixed(1))}%) = ${reference.muscleMass} ${unit}. Rounded to one decimal place.`
    : `Without a current weight, the default uses the study's average muscle mass (${parameters.referenceKg} kg), converted to ${unit}: ${reference.muscleMass} ${unit}.`;
  const fatCalculation = `Uses a rounded adult body-fat reference of ${parameters.bodyFat}%, selected from the profile's gender setting. ${gender === "male" || gender === "female" ? "" : "With no matching setting, it uses the midpoint of the reference groups. "}This is a starting default, not an individual body-fat calculation.`;
  return <section className={styles.composition} aria-label="Current body composition">
    <div className={styles.metrics}>
      <CompositionMetric label="Current weight" unit={unit} value={currentWeight} max={unit === "kg" ? 450 : 1000} color="#67e8f9" onChange={value => onChange("currentWeight", value)} />
      <CompositionMetric label="Muscle mass" unit={unit} value={reference.muscleMass} max={unit === "kg" ? 220 : 480} color="#c084fc" estimated={reference.muscleEstimated} calculation={muscleCalculation} source="https://pubmed.ncbi.nlm.nih.gov/10904038/" onChange={value => onChange("muscleMass", value)} onUseDefault={() => onChange("muscleMass", "")} />
      <CompositionMetric label="Body fat" unit="%" value={reference.bodyFat} max={99} color="#fb923c" estimated={reference.fatEstimated} calculation={fatCalculation} source="https://pubmed.ncbi.nlm.nih.gov/19812179/" onChange={value => onChange("bodyFat", value)} onUseDefault={() => onChange("bodyFat", "")} />
    </div>
  </section>;
}
