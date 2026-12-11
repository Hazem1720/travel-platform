"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useInView } from "motion/react";
import { ArrowRight, Moon, Sun, Sunrise, Sunset } from "lucide-react";

import { DESTINATIONS, localClock } from "@/lib/destinations";
import { cn } from "@/lib/utils";

type Period = "Morning" | "Afternoon" | "Evening" | "Night";

// Each time of day is one livery colour with its own ink, so the board
// shows at a glance where the sun is up.
const PERIODS: Record<Period, { icon: typeof Sun; chip: string; dot: string }> =
  {
    Morning: {
      icon: Sunrise,
      chip: "bg-primary text-primary-foreground",
      dot: "text-primary",
    },
    Afternoon: {
      icon: Sun,
      chip: "bg-accent text-accent-foreground",
      dot: "text-accent",
    },
    Evening: {
      icon: Sunset,
      chip: "bg-livery-1 text-stub-ink",
      dot: "text-livery-1",
    },
    Night: {
      icon: Moon,
      chip: "bg-secondary text-secondary-foreground",
      dot: "text-secondary-foreground",
    },
  };

function periodAt(timeZone: string, now: Date): Period {
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", {
      hour: "2-digit",
      hourCycle: "h23",
      timeZone,
    }).format(now),
  );
  if (hour >= 5 && hour < 11) return "Morning";
  if (hour >= 11 && hour < 17) return "Afternoon";
  if (hour >= 17 && hour < 21) return "Evening";
  return "Night";
}

/**
 * One split-flap cell. The character is the key of its inner span, so a new
 * character remounts it and the flap falls again; `delay` staggers the fall.
 * The board is visible without JavaScript: the flap only replays a
 * character that is already there.
 */
function Flap({
  char,
  delay,
  play,
  className,
}: {
  char: string;
  delay: number;
  play: boolean;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "relative grid h-[1.5em] w-[1.1em] place-items-center overflow-hidden rounded-[6px] bg-chrome-deep [perspective:240px]",
        className,
      )}
    >
      <span
        key={char}
        className={cn(
          "block leading-none",
          play && "animate-flap motion-reduce:animate-flap-fade",
        )}
        style={play ? { animationDelay: `${delay}ms` } : undefined}
      >
        {char}
      </span>
      {/* The hinge line between the two halves of the flap. */}
      <span className="pointer-events-none absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-slot/70" />
    </span>
  );
}

/**
 * The eight course destinations as a split-flap departures board. Each row
 * opens the flight search to that city; its clock is the local time there,
 * and a chip says whether it is morning, afternoon, evening or night.
 */
export function DeparturesBoard() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.25 });
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    const start = window.setTimeout(() => setNow(new Date()), 0);
    const id = window.setInterval(() => setNow(new Date()), 15_000);
    return () => {
      window.clearTimeout(start);
      window.clearInterval(id);
    };
  }, []);

  return (
    // The board is always the night airport: `dark` scopes the night tokens
    // to it in both themes.
    <div
      ref={ref}
      className="dark overflow-hidden rounded-[22px] bg-slot text-foreground"
    >
      <div aria-hidden className="h-2.5 livery-band" />
      <div
        aria-hidden
        className="hidden grid-cols-[9.5rem_minmax(0,1fr)_9rem_8.5rem_2.5rem] gap-4 border-b border-border px-6 py-3 font-mono text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase sm:grid"
      >
        <span>Flight to</span>
        <span>City</span>
        <span>Right now</span>
        <span>Local time</span>
      </div>
      <ul aria-label="Destinations" className="divide-y divide-border">
        {DESTINATIONS.map((d, row) => {
          const clock = now ? localClock(d.timeZone, now) : "--:--";
          const period = now ? periodAt(d.timeZone, now) : null;
          const look = period ? PERIODS[period] : null;
          const Icon = look?.icon;
          return (
            <li key={d.code}>
              <Link
                href={`/flights?from=${d.code === "CAI" ? "DXB" : "CAI"}&to=${d.code}`}
                className="group grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 px-3.5 py-3 transition-colors duration-150 outline-none focus-visible:bg-chrome sm:grid-cols-[9.5rem_minmax(0,1fr)_9rem_8.5rem_2.5rem] sm:gap-x-4 sm:px-6 sm:py-3.5 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-chrome"
              >
                <span
                  aria-hidden
                  className="flex gap-0.5 font-heading text-[1.3rem] font-bold text-accent sm:gap-1 sm:text-[1.9rem]"
                >
                  {d.code.split("").map((c, i) => (
                    <Flap
                      key={i}
                      char={c}
                      play={inView}
                      delay={row * 70 + i * 45}
                    />
                  ))}
                </span>

                <span aria-hidden className="min-w-0">
                  <span className="flex items-center gap-1.5 text-base leading-tight font-bold whitespace-nowrap sm:gap-2 sm:text-lg">
                    {Icon && (
                      <Icon
                        aria-hidden
                        className={cn("size-4 shrink-0 sm:hidden", look?.dot)}
                      />
                    )}
                    {d.city}
                  </span>
                  <span className="block truncate text-[13px] text-muted-foreground sm:text-sm">
                    {d.sight}
                  </span>
                </span>

                <span aria-hidden className="hidden sm:block">
                  {period && look && Icon && (
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold",
                        look.chip,
                      )}
                    >
                      <Icon aria-hidden className="size-4" />
                      {period}
                    </span>
                  )}
                </span>

                <span
                  aria-hidden
                  className="flex gap-0.5 font-mono text-[15px] font-semibold tabular-nums sm:text-xl"
                >
                  {clock.split("").map((c, i) =>
                    c === ":" ? (
                      <span
                        key={i}
                        aria-hidden
                        className="grid w-[0.45em] place-items-center text-muted-foreground"
                      >
                        :
                      </span>
                    ) : (
                      <Flap
                        key={i}
                        char={c}
                        play={inView}
                        delay={row * 70 + 180 + i * 45}
                      />
                    ),
                  )}
                </span>

                <ArrowRight
                  aria-hidden
                  className="hidden size-5 text-accent opacity-0 transition-[opacity,translate] duration-200 ease-out group-focus-visible:translate-x-1 group-focus-visible:opacity-100 sm:block [@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-x-1 [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-100"
                />

                <span className="sr-only">
                  {`${d.code}, ${d.city}, ${d.sight}. Local time ${clock}${period ? `, ${period.toLowerCase()}` : ""}. Search flights.`}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
