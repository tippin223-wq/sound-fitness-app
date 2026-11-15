import type { CSSProperties, ReactNode } from "react";
import styles from "./SectionEyebrow.module.css";

export default function SectionEyebrow({ children, icon, className = "", style }: {
  children: ReactNode; icon: ReactNode; className?: string; style?: CSSProperties;
}) {
  return <p className={`${styles.eyebrow} ${className}`} style={style}><span className={styles.icon} aria-hidden="true">{icon}</span><span className={styles.label}>{children}</span></p>;
}
