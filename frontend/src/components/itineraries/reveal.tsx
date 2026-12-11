"use client";

import { AnimatePresence, motion } from "motion/react";

/**
 * An inline panel (a form under a row) that opens and closes instead of
 * popping in, so the rows below move with it. 200ms; under reduced motion
 * only the fade is left (MotionProvider).
 */
export function Reveal({
  open,
  children,
}: {
  open: boolean;
  children: React.ReactNode;
}) {
  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="overflow-hidden"
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
