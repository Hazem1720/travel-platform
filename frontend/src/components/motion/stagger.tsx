"use client";

import { motion, type HTMLMotionProps, type Variants } from "motion/react";

const container: Variants = {
  hidden: {},
  shown: { transition: { staggerChildren: 0.06 } },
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
 */
export function Stagger(props: HTMLMotionProps<"div">) {
  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="shown"
      {...props}
    />
  );
}

export function StaggerItem(props: HTMLMotionProps<"div">) {
  return <motion.div variants={item} {...props} />;
}
