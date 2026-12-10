"use client";

import { AnimatePresence, motion } from "motion/react";

import { formatCents } from "@/lib/money";
import { cn } from "@/lib/utils";

/**
 * A total that slides to its new value instead of snapping, so a change
 * reads as adding to (or taking from) the stay. 200ms on the house curve
 * (MotionProvider); under reduced motion only the fade remains.
 */
export function RollingMoney({
  cents,
  className,
}: {
  cents: number;
  className?: string;
}) {
  return (
    <span
      className={cn("relative block overflow-hidden tabular-nums", className)}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={cents}
          className="block"
          initial={{ y: "40%", opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: "-40%", opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          {formatCents(cents)}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
