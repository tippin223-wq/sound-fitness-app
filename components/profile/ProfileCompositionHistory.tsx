"use client";

import { useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Trash2 } from "lucide-react";
import styles from "./ProfileCompositionHistory.module.css";

const tabs = [
  { key: "weight", label: "Current weight", color: "#67e8f9" },
  { key: "muscleMass", label: "Muscle mass", color: "#c084fc" },
  { key: "bodyFat", label: "Body fat", color: "#fb923c" },
] as const;
type HistoryEntry = { savedAt: string; timestamp: number; index: number; weight: string; muscleMass: string; bodyFat: string };

export default function ProfileCompositionHistory({ entries, current, unit, pendingAt, error, onRemoveWeight, onClose }: {
  entries: HistoryEntry[]; current: { weight: string; muscleMass: string; bodyFat: string }; unit: "lb" | "kg";
  pendingAt?: string; error?: string; onRemoveWeight: (index: number) => void; onClose: () => void;
}) {
  const id = useId();
  const [active, setActive] = useState(0);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const tab = tabs[active];
  const displayUnit = tab.key === "bodyFat" ? "%" : unit;
  const history = entries.filter(entry => entry[tab.key].trim() && Number.isFinite(entry.timestamp)).sort((a, b) => b.timestamp - a.timestamp);
  if (typeof document === "undefined") return null;
  return createPortal(<dialog ref={node => { if (node && !node.open) node.showModal(); }} className={`profile-location-dialog ${styles.dialog}`} aria-labelledby={`${id}-title`} onPointerDown={event => event.stopPropagation()} onPointerUp={event => event.stopPropagation()} onClick={event => event.stopPropagation()} onCancel={onClose} onClose={onClose}>
    <header className={styles.header}><h2 id={`${id}-title`}>Composition history</h2><button type="button" onClick={onClose}>Done</button></header>
    <div className={styles.tabs} role="tablist" aria-label="Composition measurement histories">{tabs.map((item, index) => <button ref={node => { tabRefs.current[index] = node; }} type="button" role="tab" id={`${id}-tab-${item.key}`} aria-selected={active === index} aria-controls={`${id}-panel-${item.key}`} tabIndex={active === index ? 0 : -1} key={item.key} style={{ color: item.color }} onClick={() => setActive(index)} onKeyDown={event => {
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
      event.preventDefault(); event.stopPropagation();
      const next = event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1 : (active + (event.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
      setActive(next); tabRefs.current[next]?.focus();
    }}>{item.label}</button>)}</div>
    <section role="tabpanel" id={`${id}-panel-${tab.key}`} aria-labelledby={`${id}-tab-${tab.key}`} tabIndex={0}>
      <p className={styles.current}>Current <strong style={{ color: tab.color }}>{current[tab.key] ? `${current[tab.key]} ${displayUnit}` : "Not recorded"}</strong></p>
      {tab.key !== "weight" && !current[tab.key] && <p className={styles.empty}>The dial shows an average starting value (default). Default values are not recorded measurements or history. Goal projections retain a (started from default) note.</p>}
      {error && <p role="alert" className={styles.error}>{error}</p>}
      {history.length ? <ul className={styles.history}>{history.map(entry => <li key={`${entry.savedAt}:${entry.index}`}>
        <time dateTime={entry.savedAt}>{new Date(entry.timestamp).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}</time>
        <strong>{entry[tab.key]} {displayUnit}{entry.savedAt === pendingAt && <small>Pending</small>}</strong>
        {tab.key === "weight" && <button type="button" aria-label={entry.savedAt === pendingAt ? "Cancel pending weight change" : `Delete ${entry.weight} ${unit} weigh-in from ${new Date(entry.timestamp).toLocaleDateString()}`} onClick={() => onRemoveWeight(entry.index)}><Trash2 size={16} aria-hidden="true" /></button>}
      </li>)}</ul> : <p className={styles.empty}>No {tab.label.toLowerCase()} history recorded yet.</p>}
    </section>
  </dialog>, document.body);
}
