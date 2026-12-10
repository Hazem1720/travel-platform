"use client";

import { useEffect, useState } from "react";

/** Whole seconds left until `until` (ISO time), or null once it has passed. */
export function useSecondsLeft(
  until: string | null | undefined,
): number | null {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  if (!until) return null;
  const left = Math.floor((Date.parse(until) - now) / 1000);
  return left > 0 ? left : null;
}

/** 527 → "8:47". */
export function formatLeft(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
