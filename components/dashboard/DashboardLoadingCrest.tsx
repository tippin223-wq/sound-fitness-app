"use client";

import Image from "next/image";
import crest from "./loading-crest.webp";
import styles from "./DashboardLoading.module.css";

// Account loading, portal mounting and WebGL startup can each replace the
// image. Continue the first reveal on the same clock across those handoffs.
let revealedAt: number | undefined;

function reveal(image: HTMLImageElement) {
  if (!image.complete || !image.naturalWidth || image.dataset.ready) return;
  const now = performance.now();
  revealedAt ??= now;
  image.style.animationDelay = `${revealedAt - now}ms`;
  image.dataset.ready = "true";
}

function restoreCrest(image: HTMLImageElement | null) {
  // A decoded cache hit can be shown before the next paint, without waiting
  // for another asynchronous load callback on the replacement element.
  if (image && revealedAt !== undefined) reveal(image);
}

export default function DashboardLoadingCrest() {
  return (
    <Image
      ref={restoreCrest}
      src={crest}
      alt="Sound Fitness"
      width={160}
      height={160}
      preload
      unoptimized
      className={styles.crest}
      onLoad={({ currentTarget }) => reveal(currentTarget)}
    />
  );
}
