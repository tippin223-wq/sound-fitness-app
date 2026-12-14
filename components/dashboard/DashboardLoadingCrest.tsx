"use client";

import Image from "next/image";
import { useState } from "react";
import styles from "./DashboardLoading.module.css";

export default function DashboardLoadingCrest() {
  const [ready, setReady] = useState(false);

  // Next Image fires onLoad after decoding, including for cached images.
  // Keep the crest's space reserved while the PNG is arriving.
  return (
    <Image
      src="/sound-crest-avatar.png"
      alt="Sound Fitness"
      width={160}
      height={160}
      preload
      unoptimized
      className={styles.crest}
      style={{ opacity: ready ? 1 : 0 }}
      onLoad={({ currentTarget }) => setReady(currentTarget.naturalWidth > 0)}
    />
  );
}
