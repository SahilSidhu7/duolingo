"use client";

import { useEffect, useState } from "react";

/** "12:34"-style countdown to an ISO timestamp in the learner's (possibly day-shifted) clock. */
export function useCountdown(target: string | null, dayOffset = 0) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!target) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [target]);
  if (!target) return "";
  const skew = dayOffset * 86_400_000;
  const ms = Math.max(0, new Date(target).getTime() - (now + skew));
  const m = Math.floor(ms / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  return `${m}:${s.toString().padStart(2, "0")}`;
}
