"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import ProfileNavigationArrow from "./ProfileNavigationArrow";
import { Gauge } from "lucide-react";
import styles from "./ProfileHero.module.css";

export default function MemberStatsRail({children, heightCm, weightKg, accent = "#7dd3fc", stacked = false}: {
  children: ReactNode;
  heightCm: number | null;
  weightKg: number | null;
  accent?: string;
  stacked?: boolean;
}) {
  const rail = useRef<HTMLDivElement>(null);
  const [overflow, setOverflow] = useState(false);
  const bmi = heightCm !== null && weightKg !== null && Number.isFinite(heightCm) && Number.isFinite(weightKg) && heightCm > 0 && weightKg > 0
    ? weightKg / (heightCm / 100) ** 2 : null;

  useEffect(() => {
    const node = rail.current;
    if (!node) return;
    const measure = () => setOverflow(node.scrollWidth > node.clientWidth + 1);
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    Array.from(node.children).forEach(child => observer.observe(child));
    measure();
    return () => observer.disconnect();
  }, [children, bmi]);

  return <div className={styles.memberStatsRow} data-stacked={stacked || undefined} style={{color: accent, "--stats-accent": accent} as CSSProperties}>
    {overflow && <button type="button" aria-label="Scroll member stats right" className={styles.memberStatsArrow} onClick={() => {
      const node = rail.current;
      if (!node) return;
      const atEnd = node.scrollLeft + node.clientWidth >= node.scrollWidth - 2;
      node.scrollTo({left: atEnd ? 0 : node.scrollLeft + node.clientWidth * .65, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"});
    }}><ProfileNavigationArrow direction="right"/></button>}
    <div ref={rail} className={styles.memberStatsRail} role="group" aria-label="Member basics" tabIndex={0}>
      {children}
      <span title="Body mass index, calculated from current weight and height"><Gauge aria-hidden="true" />BMI {bmi === null ? "—" : bmi.toFixed(1)}</span>
    </div>
  </div>;
}
