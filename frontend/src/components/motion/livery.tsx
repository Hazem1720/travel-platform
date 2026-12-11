"use client";

import { motion, stagger, type Variants } from "motion/react";
import { Plane } from "lucide-react";

import { cn } from "@/lib/utils";

// The curve and length of the hero's stripes (`animate-stripe-in`), so every
// stripe on the page paints in alike.
const STRIPE = { duration: 1.4, ease: [0.65, 0, 0.35, 1] } as const;
// The pass plane's curve (`animate-fly`): on-screen travel, eased both ends.
const FLIGHT = { duration: 3.2, ease: [0.45, 0, 0.55, 1] } as const;

const paint: Variants = {
  hidden: { clipPath: "inset(0 100% 0 0)" },
  shown: { clipPath: "inset(0 0% 0 0)", transition: STRIPE },
};

/**
 * The livery band (tangerine, mustard, red) along a section edge, painting
 * in from the left the first time it is scrolled to, like the hero stripes.
 * The outer box is the one watched: a fully clipped element has no visible
 * area, so it would never count as in view. Under reduced motion the band
 * is simply there.
 */
export function LiveryRule({ className }: { className?: string }) {
  return (
    <motion.div
      aria-hidden
      initial="hidden"
      whileInView="shown"
      viewport={{ once: true, margin: "-40px" }}
      className={className}
    >
      <motion.div
        variants={paint}
        className="h-2.5 livery-band motion-reduce:[clip-path:none]!"
      />
    </motion.div>
  );
}

const band: Variants = {
  hidden: { clipPath: "inset(0 100% 0 0)" },
  shown: {
    clipPath: "inset(0 0% 0 0)",
    transition: { duration: 0.45, delay: 0.08 },
  },
};

/**
 * A card's coloured band that wipes in from the left while its card rises,
 * inside a `Stagger` list (the trip cards). Elsewhere it is a plain band.
 */
export function WipeBand({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <motion.span
      variants={band}
      className={cn("motion-reduce:[clip-path:none]!", className)}
    >
      {children}
    </motion.span>
  );
}

const board: Variants = {
  hidden: {},
  shown: { transition: { delayChildren: stagger(0.06, { startDelay: 0.15 }) } },
};
const letter: Variants = {
  hidden: { y: "-100%", opacity: 0 },
  // The pass codes' flip (`animate-flip-in`): a small overshoot, 0.5s.
  shown: {
    y: 0,
    opacity: 1,
    transition: { duration: 0.5, ease: [0.34, 1.56, 0.64, 1] },
  },
};

/**
 * An airport code whose letters drop in one by one like a departures board
 * when its card arrives in a `Stagger` list (the stay cards). The even
 * cadence is the split-flap board's. Elsewhere it is plain text; under
 * reduced motion the letters only fade.
 */
export function FlipCode({ code }: { code: string }) {
  return (
    <motion.span
      variants={board}
      className="inline-flex overflow-hidden"
      aria-label={code}
    >
      {[...code].map((ch, i) => (
        <motion.span
          key={`${ch}-${i}`}
          variants={letter}
          aria-hidden
          className="inline-block"
        >
          {ch}
        </motion.span>
      ))}
    </motion.span>
  );
}

/**
 * A plane crossing a band once, climbing gently, the first time the band is
 * well in view (the closing "Where to next?"). The band must clip it
 * (`overflow-hidden`). It is not shown under reduced motion.
 */
export function FlyBy({ className }: { className?: string }) {
  return (
    <motion.div
      aria-hidden
      initial={{ x: "-6%", y: 18 }}
      whileInView={{ x: "104%", y: -6 }}
      viewport={{ once: true, amount: 0.6 }}
      transition={FLIGHT}
      className={cn(
        "pointer-events-none absolute inset-x-0 motion-reduce:hidden",
        className,
      )}
    >
      <Plane className="size-7 rotate-[35deg] fill-current text-accent" />
    </motion.div>
  );
}
