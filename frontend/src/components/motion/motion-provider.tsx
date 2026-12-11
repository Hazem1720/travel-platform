"use client";

import { MotionConfig } from "motion/react";

// Global animation defaults. reducedMotion="user" turns transform animations
// off for people who ask their OS for reduced motion (accessibility).
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig
      reducedMotion="user"
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </MotionConfig>
  );
}
