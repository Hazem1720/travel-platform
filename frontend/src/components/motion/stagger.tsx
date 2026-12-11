"use client";

import {
  motion,
  stagger,
  type HTMLMotionProps,
  type Variants,
} from "motion/react";

// The gaps shrink as the group goes on (the delays follow the site's
// ease-out), so three cards arrive as one wave, not a metronome.
const container: Variants = {
  hidden: {},
  shown: { transition: { delayChildren: stagger(0.08, { ease: "easeOut" }) } },
};

const item: Variants = {
  hidden: { opacity: 0, y: 12 },
  shown: { opacity: 1, y: 0 },
};

/**
 * Lists whose items appear one after another (search results, cards):
 *   <Stagger className="grid gap-4">
 *     {flights.map((f) => <StaggerItem key={f.id}>...</StaggerItem>)}
 *   </Stagger>
 * `inView` waits until the list is scrolled to (homepage sections); without
 * it the list plays on mount. Motion inside an item that uses the same
 * "hidden" / "shown" variants (WipeBand, FlipCode) plays with its item.
 */
export function Stagger({
  inView = false,
  ...props
}: HTMLMotionProps<"div"> & { inView?: boolean }) {
  return (
    <motion.div
      variants={container}
      initial="hidden"
      {...(inView
        ? { whileInView: "shown", viewport: { once: true, margin: "-60px" } }
        : { animate: "shown" })}
      {...props}
    />
  );
}

export function StaggerItem(props: HTMLMotionProps<"div">) {
  return <motion.div variants={item} {...props} />;
}
