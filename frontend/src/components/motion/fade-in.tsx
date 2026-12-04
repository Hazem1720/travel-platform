"use client";

import { motion, type HTMLMotionProps } from "motion/react";

type FadeInProps = HTMLMotionProps<"div"> & {
  /** Seconds to wait before starting. */
  delay?: number;
  /** Slide in from this direction while fading. */
  from?: "below" | "above" | "left" | "right" | "none";
  /** Animate when scrolled into view instead of on mount. */
  inView?: boolean;
};

const OFFSET = 16;
const offsets = {
  below: { y: OFFSET },
  above: { y: -OFFSET },
  left: { x: -OFFSET },
  right: { x: OFFSET },
  none: {},
};

/**
 * Fades (and slides) its children in. Usable from Server Components:
 *   <FadeIn delay={0.1}><Card>...</Card></FadeIn>
 *   <FadeIn inView from="left">...</FadeIn>
 */
export function FadeIn({
  delay = 0,
  from = "below",
  inView = false,
  transition,
  ...props
}: FadeInProps) {
  const hidden = { opacity: 0, ...offsets[from] };
  const shown = { opacity: 1, x: 0, y: 0 };
  return (
    <motion.div
      initial={hidden}
      {...(inView
        ? { whileInView: shown, viewport: { once: true, margin: "-60px" } }
        : { animate: shown })}
      transition={{ delay, ...transition }}
      {...props}
    />
  );
}
