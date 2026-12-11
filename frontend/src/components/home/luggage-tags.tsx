"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import { DESTINATIONS, localClock } from "@/lib/destinations";
import { cn } from "@/lib/utils";

// Tag colours cycle through the livery, each with an ink that reads on it.
const TAGS = [
  "bg-primary text-primary-foreground",
  "bg-accent text-accent-foreground",
  "bg-livery-1 text-stub-ink",
  "bg-card text-card-foreground",
  "bg-chrome-deep text-chrome-foreground",
  "bg-secondary text-secondary-foreground",
  "bg-accent text-accent-foreground",
  "bg-primary text-primary-foreground",
];

/**
 * The eight course destinations as luggage tags on a rail. Each tag opens
 * the flight search from Cairo to that city; its clock is the local time
 * there now.
 */
export function LuggageTags() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const start = window.setTimeout(() => setNow(new Date()), 0);
    const id = window.setInterval(() => setNow(new Date()), 30_000);
    return () => {
      window.clearTimeout(start);
      window.clearInterval(id);
    };
  }, []);

  return (
    <ul
      aria-label="Destinations"
      className="-mx-4 flex snap-x scroll-px-4 [scrollbar-width:none] gap-5 overflow-x-auto px-4 pt-4 pb-10 sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-4 lg:gap-x-8 lg:gap-y-4 lg:overflow-visible lg:px-0 lg:pb-0"
    >
      {DESTINATIONS.map((d, i) => (
        <li key={d.code} className="shrink-0 snap-start lg:shrink">
          <Link
            href={`/flights?from=${d.code === "CAI" ? "DXB" : "CAI"}&to=${d.code}`}
            className="group relative block w-56 origin-top pt-11 outline-none hover:animate-swing focus-visible:animate-swing motion-reduce:hover:animate-none motion-reduce:focus-visible:animate-none lg:w-full"
          >
            {/* The string and its eyelet. */}
            <span
              aria-hidden
              className="absolute top-0 left-1/2 h-14 w-0.5 -translate-x-1/2 bg-muted-foreground before:absolute before:-top-1.5 before:left-1/2 before:size-3.5 before:-translate-x-1/2 before:rounded-full before:border-[2.5px] before:border-muted-foreground before:bg-background"
            />
            <span
              className={cn(
                "relative grid min-h-72 gap-2 rounded-t-[18px] rounded-b-[22px] px-5 pt-10 pb-5 [clip-path:polygon(22%_0,78%_0,100%_12%,100%_100%,0_100%,0_12%)] group-focus-visible:ring-4 group-focus-visible:ring-ring",
                TAGS[i % TAGS.length],
              )}
            >
              <span
                aria-hidden
                className="absolute top-3 left-1/2 size-[18px] -translate-x-1/2 rounded-full bg-background shadow-[inset_0_0_0_3px_color-mix(in_oklch,var(--foreground),transparent_88%)]"
              />
              <span className="font-heading text-4xl leading-[0.95] font-extrabold tracking-[-0.03em]">
                {d.code}
              </span>
              <span className="text-xl font-bold">{d.city}</span>
              <span className="text-[15px] leading-snug font-medium opacity-90">
                {d.sight}
              </span>
              <span className="mt-auto flex items-baseline justify-between border-t-[1.5px] border-dashed border-current pt-3 font-mono text-[13px] font-medium">
                Local
                <b className="text-xl font-semibold tracking-tight tabular-nums">
                  {now ? localClock(d.timeZone, now) : "--:--"}
                </b>
              </span>
            </span>
            <span className="sr-only">: search flights</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
