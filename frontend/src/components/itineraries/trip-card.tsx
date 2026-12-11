import { Fragment } from "react";
import Link from "next/link";
import { Plane } from "lucide-react";

import { WipeBand } from "@/components/motion";
import { destinationByCity } from "@/lib/destinations";
import { cn } from "@/lib/utils";

// The band and avatar fills cycle through the livery (DESIGN.md, Trip card),
// each with its own ink.
const BANDS = [
  "bg-primary text-primary-foreground",
  "bg-accent text-accent-foreground",
  "bg-livery-1 text-stub-ink",
];
const AVATARS = [
  "bg-livery-1 text-stub-ink",
  "bg-secondary text-secondary-foreground",
  "bg-accent text-accent-foreground",
];

/**
 * A shared trip (DESIGN.md, Trip card): a coloured band with the route and
 * days, the title and a line, then the author and a mono figure under a
 * dashed rule. Lifts and tilts on hover. Used on the homepage and the
 * public itineraries list. On the homepage the band wipes in as the card
 * rises (`WipeBand`).
 * `cities` (city ids) adds the route: the trip's airport codes in Fraunces
 * joined by dashed legs, a plane on the first, so the places lead the card
 * the way the codes lead the pass and the postcards (GEN-17). Up to three
 * codes, then "+n". It is decorative: the city names are printed under it.
 */
export function TripCard({
  href,
  route,
  days,
  title,
  line,
  author,
  initials,
  figure,
  tone = 0,
  cities,
  className,
}: {
  href: string;
  route: string;
  days: number;
  title: string;
  line: string;
  author: string;
  initials: string;
  figure: string;
  tone?: number;
  cities?: string[];
  className?: string;
}) {
  const i = tone % BANDS.length;
  const codes = [...new Set(cities ?? [])].map(
    (c) => destinationByCity(c)?.code ?? c.slice(0, 3).toUpperCase(),
  );
  return (
    <Link
      href={href}
      className={cn(
        "group grid h-full grid-rows-[auto_1fr_auto] overflow-hidden rounded-[20px] border bg-card text-card-foreground transition-[translate,rotate,box-shadow] duration-500 outline-none hover:-translate-y-1.5 hover:-rotate-1 hover:shadow-[0_30px_50px_-28px_color-mix(in_oklch,var(--shadow-ink),transparent_45%)] focus-visible:ring-2 focus-visible:ring-ring motion-reduce:hover:rotate-0",
        className,
      )}
    >
      <WipeBand
        className={`flex items-center justify-between gap-3 px-5 py-4 ${BANDS[i]}`}
      >
        <b className="min-w-0 font-heading text-xl leading-tight font-bold text-balance">
          {route}
        </b>
        <span className="shrink-0 font-mono text-xs font-semibold tracking-[0.08em] uppercase">
          {days} day{days === 1 ? "" : "s"}
        </span>
      </WipeBand>
      <span className="grid content-start gap-2 p-5">
        {codes.length > 0 && <TripRoute codes={codes} />}
        <span className="text-xl leading-snug font-bold text-balance">
          {title}
        </span>
        <span className="text-muted-foreground">{line}</span>
      </span>
      <span className="flex items-center gap-2.5 border-t border-dashed px-5 py-3.5 text-sm font-semibold">
        <span
          aria-hidden
          className={`grid size-8 shrink-0 place-items-center rounded-full text-xs font-bold ${AVATARS[i]}`}
        >
          {initials}
        </span>
        <span className="truncate">{author}</span>
        <span className="ml-auto shrink-0 font-mono text-[13px] font-medium text-muted-foreground tabular-nums">
          {figure}
        </span>
      </span>
    </Link>
  );
}

/** A dashed leg between two codes, with the plane on the first one. */
function Leg({ plane }: { plane: boolean }) {
  return (
    <span className="relative min-w-6 flex-1 border-t-2 border-dashed border-primary/40 dark:border-accent/45">
      {plane && (
        <span className="absolute top-1/2 left-1/2 grid -translate-1/2 place-items-center">
          <Plane className="size-4 rotate-45 fill-current text-primary transition-transform duration-500 ease-out motion-reduce:transition-none dark:text-accent [@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-x-3" />
        </span>
      )}
    </span>
  );
}

/**
 * The trip's route in airport codes: "CDG - plane - FRA". A one-city trip
 * flies in to its code. More than three cities end in "+n".
 */
function TripRoute({ codes }: { codes: string[] }) {
  const shown = codes.slice(0, 3);
  const more = codes.length - shown.length;
  return (
    <span
      aria-hidden
      className="mb-2 flex items-center gap-2.5 font-heading text-2xl leading-none font-bold text-primary dark:text-accent"
    >
      {shown.length === 1 && <Leg plane />}
      {shown.map((code, n) => (
        <Fragment key={code}>
          {n > 0 && <Leg plane={n === 1} />}
          <span>{code}</span>
        </Fragment>
      ))}
      {more > 0 && (
        <span className="font-mono text-xs font-semibold tracking-[0.08em] text-muted-foreground">
          +{more}
        </span>
      )}
    </span>
  );
}
