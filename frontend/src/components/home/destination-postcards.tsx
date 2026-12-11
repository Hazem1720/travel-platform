"use client";

import { useEffect, useRef, useState } from "react";
import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { useInView } from "motion/react";
import { ArrowRight, Moon, Sun, Sunrise, Sunset } from "lucide-react";

import cai from "@/assets/destinations/cai.webp";
import cdg from "@/assets/destinations/cdg.webp";
import dxb from "@/assets/destinations/dxb.webp";
import fra from "@/assets/destinations/fra.webp";
import hnd from "@/assets/destinations/hnd.webp";
import jfk from "@/assets/destinations/jfk.webp";
import lhr from "@/assets/destinations/lhr.webp";
import ruh from "@/assets/destinations/ruh.webp";
import { DESTINATIONS, localClock } from "@/lib/destinations";
import { cn } from "@/lib/utils";

type Photo = {
  src: StaticImageData;
  /** What the photo actually shows, printed on the card. */
  caption: string;
  /** Photographer on Unsplash (Unsplash License). */
  by: string;
};

const PHOTOS: Record<string, Photo> = {
  CAI: {
    src: cai,
    caption: "The Pyramids of Giza",
    by: "Osama Elsayed",
  },
  DXB: {
    src: dxb,
    caption: "Burj Khalifa over Sheikh Zayed Road",
    by: "David Rodrigo",
  },
  LHR: {
    src: lhr,
    caption: "Big Ben and the Houses of Parliament",
    by: "Marcin Nowak",
  },
  JFK: {
    src: jfk,
    caption: "The Empire State Building at sunset",
    by: "Michael Discenza",
  },
  CDG: {
    src: cdg,
    caption: "The Eiffel Tower over the Seine",
    by: "Chris Karidis",
  },
  HND: {
    src: hnd,
    caption: "Sensō-ji's Hōzōmon Gate",
    by: "Nicholas Doherty",
  },
  RUH: {
    src: ruh,
    caption: "Al Faisaliah Tower",
    by: "Tati Odintsova",
  },
  FRA: {
    src: fra,
    caption: "The Frankfurt skyline at dusk",
    by: "Matthias Münning",
  },
};

type Period = "Morning" | "Afternoon" | "Evening" | "Night";

// Each time of day is one livery colour with its own ink, and a tint laid
// over the photo, so the cards show at a glance where the sun is up.
const PERIODS: Record<
  Period,
  { icon: typeof Sun; chip: string; tint: string | null }
> = {
  Morning: {
    icon: Sunrise,
    chip: "bg-primary text-primary-foreground",
    tint: null,
  },
  Afternoon: {
    icon: Sun,
    chip: "bg-accent text-accent-foreground",
    tint: null,
  },
  Evening: {
    icon: Sunset,
    chip: "bg-livery-1 text-stub-ink",
    tint: "bg-livery-1 opacity-30",
  },
  Night: {
    icon: Moon,
    chip: "bg-chrome-deep text-chrome-foreground",
    tint: "bg-chrome-deep opacity-60",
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
 * The eight course destinations as postcards: a photo of the city with its
 * local time, tinted by the time of day there, over a ticket stub with the
 * airport code. Each card opens the flight search to that city.
 */
export function DestinationPostcards() {
  const ref = useRef<HTMLUListElement>(null);
  // Plays as the grid's top edge comes up past the bottom eighth of the
  // screen, before the cards are in full view.
  const inView = useInView(ref, { once: true, margin: "0px 0px -12% 0px" });
  const [now, setNow] = useState<Date | null>(null);
  // GEN-17: the rise starts from invisible, so a card must already be
  // hidden while it waits for it. Before, the cards showed as you scrolled
  // to them, then blinked out and rose back in once a fifth of the grid was
  // in view. They are hidden only once JavaScript runs (`now` is set on
  // mount), so without it they stay readable.
  const armed = now !== null;

  useEffect(() => {
    const start = window.setTimeout(() => setNow(new Date()), 0);
    const id = window.setInterval(() => setNow(new Date()), 15_000);
    return () => {
      window.clearTimeout(start);
      window.clearInterval(id);
    };
  }, []);

  return (
    <div>
      <ul
        ref={ref}
        aria-label="Destinations"
        className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4"
      >
        {DESTINATIONS.map((d, i) => {
          const photo = PHOTOS[d.code];
          const clock = now ? localClock(d.timeZone, now) : null;
          const period = now ? periodAt(d.timeZone, now) : null;
          const look = period ? PERIODS[period] : null;
          const Icon = look?.icon;
          return (
            <li
              key={d.code}
              className={cn(
                armed && !inView && "opacity-0",
                inView && "animate-card-rise motion-reduce:animate-card-fade",
              )}
              style={inView ? { animationDelay: `${i * 60}ms` } : undefined}
            >
              <Link
                href={`/flights?from=${d.code === "CAI" ? "DXB" : "CAI"}&to=${d.code}`}
                className={cn(
                  "group flex h-full flex-col overflow-hidden rounded-[22px] bg-card text-card-foreground ring-1 ring-border transition-[box-shadow] duration-200 outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  "[@media(hover:hover)_and_(pointer:fine)]:hover:ring-2 [@media(hover:hover)_and_(pointer:fine)]:hover:ring-primary dark:[@media(hover:hover)_and_(pointer:fine)]:hover:ring-accent",
                )}
              >
                <span className="relative block aspect-square overflow-hidden bg-muted">
                  <span
                    className={cn(
                      "absolute inset-0 block",
                      inView &&
                        "animate-photo-settle motion-reduce:animate-none",
                    )}
                    style={
                      inView ? { animationDelay: `${i * 60}ms` } : undefined
                    }
                  >
                    <Image
                      src={photo.src}
                      alt=""
                      placeholder="blur"
                      sizes="(min-width: 1024px) 25vw, 50vw"
                      className={cn(
                        "size-full object-cover transition-transform duration-500 ease-out",
                        "[@media(hover:hover)_and_(pointer:fine)]:group-hover:scale-[1.04]",
                      )}
                    />
                  </span>
                  {/* The time-of-day tint: dark where it is night now. */}
                  <span
                    aria-hidden
                    className={cn(
                      "absolute inset-0 mix-blend-multiply transition-opacity duration-700",
                      look?.tint ?? "opacity-0",
                    )}
                  />
                  {clock && period && look && Icon && (
                    <span
                      aria-hidden
                      className={cn(
                        "absolute top-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold sm:top-3 sm:left-3 sm:text-sm",
                        look.chip,
                      )}
                    >
                      <Icon aria-hidden className="size-3.5 sm:size-4" />
                      <span className="font-mono tabular-nums">{clock}</span>
                      <span className="hidden sm:inline">{period}</span>
                    </span>
                  )}
                </span>

                {/* The ticket stub, torn along a dashed perforation. */}
                <span className="flex flex-1 flex-col gap-1 border-t-[2.5px] border-dashed border-border px-3.5 pt-3 pb-3.5 sm:px-4 sm:pt-3.5 sm:pb-4">
                  <span className="flex items-center justify-between gap-2">
                    <span className="font-heading text-[1.5rem] leading-none font-bold text-primary sm:text-[1.9rem] dark:text-accent">
                      {d.code}
                    </span>
                    <ArrowRight
                      aria-hidden
                      className={cn(
                        "size-5 shrink-0 text-primary transition-transform duration-200 ease-out group-focus-visible:translate-x-1 dark:text-accent",
                        "[@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-x-1",
                      )}
                    />
                  </span>
                  <span className="text-sm leading-tight font-bold sm:text-base">
                    {d.city}
                    <span className="font-normal text-muted-foreground">
                      , {d.country}
                    </span>
                  </span>
                  <span className="text-[13px] leading-snug text-muted-foreground sm:text-sm">
                    {photo.caption}
                  </span>
                </span>

                <span className="sr-only">
                  {`${clock ? `Local time ${clock}, ${period?.toLowerCase()}. ` : ""}Search flights to ${d.city}.`}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      <p className="mt-4 text-xs text-muted-foreground">
        Photos from Unsplash by{" "}
        {DESTINATIONS.map((d) => PHOTOS[d.code].by).join(", ")}.
      </p>
    </div>
  );
}
