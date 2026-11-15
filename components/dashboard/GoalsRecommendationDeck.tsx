"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Flag, Target, CalendarDays, ShieldCheck, Utensils } from "lucide-react";
import type { GoalRecommendation } from "@/lib/planning/goalRecommendations";
import { ROUTES } from "@/lib/routes";
import styles from "@/app/dashboard/goals/goals.module.css";

const questionActions: Record<number, string> = {0: "Set goal name and timeline", 1: "Choose goal direction", 2: "Set goal milestones", 4: "Adjust weekly training targets", 5: "Set nutrition and water targets"};
const questionIcons = {0: Flag, 1: Target, 2: Target, 4: CalendarDays, 5: Utensils};

export default function GoalsRecommendationDeck({items, onQuestion}: {items: GoalRecommendation[]; onQuestion: (index: number) => void}) {
  const rail = useRef<HTMLDivElement>(null);
  const drag = useRef<{id: number; x: number; left: number; moved: boolean} | null>(null);
  const suppressClick = useRef(false);
  const [active, setActive] = useState(0);
  const choose = (index: number) => {
    if (!items.length) return;
    const node = rail.current;
    const next = (index + items.length) % items.length;
    setActive(next);
    const card = node?.children[next] as HTMLElement | undefined;
    if (node && card) node.scrollTo({left: card.offsetLeft - (node.clientWidth - card.offsetWidth) / 2, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"});
  };
  return <div className={styles.recommendationDeck}>
    <div ref={rail} className={styles.recommendationRail} role="region" aria-label="Goal recommendations" onScroll={event => {
      const node = event.currentTarget;
      const center = node.scrollLeft + node.clientWidth / 2;
      let closest = 0, distance = Infinity;
      Array.from(node.children).forEach((child, index) => {const card = child as HTMLElement; const delta = Math.abs(card.offsetLeft + card.offsetWidth / 2 - center); if (delta < distance) {distance = delta; closest = index;}});
      setActive(closest);
    }} onWheel={event => event.stopPropagation()}
      onPointerDown={event => {
        event.stopPropagation();
        if (event.pointerType !== "mouse" || event.button !== 0 || (event.target as HTMLElement).closest("button,a")) return;
        suppressClick.current = false; drag.current = {id: event.pointerId, x: event.clientX, left: event.currentTarget.scrollLeft, moved: false};
      }} onPointerMove={event => {
        const state = drag.current; if (!state || state.id !== event.pointerId) return;
        const delta = event.clientX - state.x;
        if (!state.moved && Math.abs(delta) < 6) return;
        event.preventDefault(); event.stopPropagation(); state.moved = true; suppressClick.current = true;
        event.currentTarget.setPointerCapture(event.pointerId); event.currentTarget.dataset.dragging = "true";
        event.currentTarget.scrollLeft = state.left - delta;
      }} onPointerUp={event => {
        const state = drag.current; if (!state || state.id !== event.pointerId) return;
        event.stopPropagation(); drag.current = null; delete event.currentTarget.dataset.dragging;
        if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
      }} onPointerCancel={event => {drag.current = null; delete event.currentTarget.dataset.dragging;}}
      onLostPointerCapture={event => {drag.current = null; delete event.currentTarget.dataset.dragging;}}
      onClickCapture={event => {if (suppressClick.current) {event.preventDefault(); event.stopPropagation(); suppressClick.current = false;}}}>
      {items.map((item, index) => {
        const Icon = item.profile ? ShieldCheck : questionIcons[item.question as keyof typeof questionIcons] ?? Target;
        return <article key={item.title} className={styles.recommendationCard} data-highlighted={active === index} aria-current={active === index ? "true" : undefined} tabIndex={0} onFocus={() => {if (index !== active) choose(index);}} onKeyDown={event => {
        if (event.target !== event.currentTarget || !["ArrowLeft", "ArrowRight"].includes(event.key)) return;
        event.preventDefault(); event.stopPropagation(); choose(active + (event.key === "ArrowRight" ? 1 : -1));
      }}>
        <span className={styles.recommendationNumber}>{index + 1} / {items.length}</span><h3><Icon aria-hidden="true" /><span>{item.title}</span></h3><p>{item.detail}</p>
        {item.profile ? <Link href={ROUTES.dashboard.profile}>Edit areas needing care in Profile</Link> : <button type="button" onClick={() => onQuestion(item.question ?? 0)}>{questionActions[item.question ?? 0] ?? "Edit goal details"}</button>}
      </article>;})}
    </div>
    <nav className={styles.goalQuestionArrows} aria-label="Recommendation highlight controls">
      <button type="button" aria-label="Highlight previous recommendation" onClick={() => choose(active - 1)}><ChevronLeft aria-hidden="true" /></button>
      <span>{Math.min(active + 1, items.length)} of {items.length}</span>
      <button type="button" aria-label="Highlight next recommendation" onClick={() => choose(active + 1)}><ChevronRight aria-hidden="true" /></button>
    </nav>
  </div>;
}
