"use client";

import { useEffect, useRef } from "react";
import {
  Bed,
  Check,
  Landmark,
  Link2,
  MapPin,
  Plane,
  PlaneLanding,
  Plus,
  Search,
} from "lucide-react";

import { mountPlanner, type IconName, type Icons } from "./planner-engine";
import "./planner-demo.css";

const ICONS: Record<IconName, typeof Bed> = {
  link: Link2,
  check: Check,
  plus: Plus,
  search: Search,
  landing: PlaneLanding,
  bed: Bed,
  landmark: Landmark,
  plane: Plane,
  pin: MapPin,
};

/**
 * The animated trip planner on the homepage. The icons are rendered once by
 * React (hidden) and copied into the illustration, so it uses the app's own
 * icon set.
 */
export function PlannerDemo({ className }: { className?: string }) {
  const host = useRef<HTMLDivElement>(null);
  const sprites = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!host.current || !sprites.current) return;
    const icons = {} as Icons;
    sprites.current
      .querySelectorAll<SVGElement>("[data-icon]")
      .forEach((svg) => {
        icons[svg.dataset.icon as IconName] = svg.outerHTML;
      });
    return mountPlanner(host.current, icons);
  }, []);

  return (
    <div className={className}>
      <div
        ref={host}
        role="img"
        aria-label="Illustration: a booked flight and hotel are dragged into day one of a Paris trip, a museum is added to day two, the budget updates in Egyptian pounds and the trip is shared."
      />
      <div ref={sprites} hidden>
        {(Object.keys(ICONS) as IconName[]).map((name) => {
          const Icon = ICONS[name];
          return <Icon key={name} data-icon={name} />;
        })}
      </div>
    </div>
  );
}
