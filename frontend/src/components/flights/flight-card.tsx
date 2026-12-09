import Link from "next/link";
import { ArrowRight, Briefcase, Plane, Users } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { Schema } from "@/lib/api/types";
import {
  dayShift,
  duration,
  localDate,
  localTime,
  money,
} from "@/lib/flights/format";
import type { CabinCategory } from "@/lib/flights/search";
import { cn } from "@/lib/utils";

type FlightOption = Schema<"FlightOptionDto">;

/**
 * One search result (FLT-11): airline, flight number, local times, duration
 * and every cabin with its price, seats left and bags. Each cabin has a
 * "Select" link built by the page (one way, outbound or return leg).
 */
export function FlightCard({
  flight,
  detailsHref,
  selectHref,
  onlyCabin,
  selectedCabin,
  passengers,
}: {
  flight: FlightOption;
  detailsHref: string;
  /** The link for "Select" on a cabin, or null when it cannot be chosen. */
  selectHref: (cabin: CabinCategory) => string | null;
  /** Round trip, return leg: only the cabin chosen on the way out. */
  onlyCabin?: CabinCategory;
  selectedCabin?: CabinCategory;
  passengers: number;
}) {
  const cabins = onlyCabin
    ? flight.cabins.filter((c) => c.category === onlyCabin)
    : flight.cabins;
  const shift = dayShift(flight.departure.local, flight.arrival.local);

  return (
    <Card className="gap-0 overflow-hidden rounded-[22px] border-transparent py-0 shadow-[0_18px_30px_-26px_color-mix(in_oklch,var(--shadow-ink),transparent_35%)] transition-[translate,box-shadow] duration-500 hover:-translate-y-0.5">
      <CardContent className="grid p-0 md:grid-cols-[1.1fr_1.4fr]">
        <div className="relative space-y-4 p-5 pt-7 md:ticket-notch md:[--notch-x:100%]">
          <div
            aria-hidden
            className="absolute inset-x-0 top-0 h-1.5 livery-band"
          />
          <div className="flex items-center gap-3">
            <AirlineLogo
              name={flight.airline.name}
              logo={flight.airline.logo}
            />
            <div className="min-w-0">
              <p className="truncate font-bold">{flight.airline.name}</p>
              <p className="text-sm text-muted-foreground">
                {flight.flightNumber}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div>
              <p className="font-mono text-2xl font-bold tracking-tight tabular-nums">
                {localTime(flight.departure.local)}
              </p>
              <p className="text-sm font-medium">{flight.from.code}</p>
            </div>
            <div className="flex flex-1 flex-col items-center text-xs text-muted-foreground">
              <span>{duration(flight.durationMinutes)}</span>
              <span className="my-1 flex w-full items-center gap-1">
                <span className="h-0 flex-1 border-t-2 border-dotted border-muted-foreground/50" />
                <Plane
                  className="size-4 rotate-45 fill-current text-primary"
                  aria-hidden
                />
                <span className="h-0 flex-1 border-t-2 border-dotted border-muted-foreground/50" />
              </span>
              <span>Direct</span>
            </div>
            <div className="text-right">
              <p className="font-mono text-2xl font-bold tracking-tight tabular-nums">
                {localTime(flight.arrival.local)}
                {shift && (
                  <sup
                    className="ml-0.5 text-xs font-bold text-primary"
                    title="Arrives on a later day"
                  >
                    {shift}
                  </sup>
                )}
              </p>
              <p className="text-sm font-medium">{flight.to.code}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
            <span>{localDate(flight.departure.local)}, local times</span>
            <Link href={detailsHref} className="text-primary hover:underline">
              Flight details
            </Link>
          </div>
        </div>

        <ul className="relative grid content-center gap-2 bg-muted p-4 before:absolute before:inset-x-5 before:top-0 before:border-t-2 before:border-dashed before:border-border md:ticket-notch md:[--notch-x:0] md:before:inset-x-auto md:before:inset-y-5 md:before:left-0 md:before:border-t-0 md:before:border-l-2">
          {cabins.map((cabin) => {
            const href = selectHref(cabin.category);
            const enough = cabin.availableSeats >= passengers;
            const chosen = selectedCabin === cabin.category;
            return (
              <li
                key={cabin._id}
                className={cn(
                  "flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl bg-card p-3",
                  chosen && "ring-2 ring-primary",
                )}
              >
                <div className="min-w-32 flex-1">
                  <p className="font-medium">{cabin.category}</p>
                  <p className="flex flex-wrap gap-x-3 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <Users className="size-3" aria-hidden />
                      {cabin.availableSeats} seat
                      {cabin.availableSeats === 1 ? "" : "s"} left
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Briefcase className="size-3" aria-hidden />
                      {cabin.freeBags} x {cabin.maxKgPerBag} kg
                    </span>
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-heading text-lg font-extrabold tabular-nums">
                    {money(cabin.totalFare)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {money(cabin.price)} per seat
                  </p>
                </div>
                {chosen ? (
                  <Badge variant="default">Selected</Badge>
                ) : href && enough && flight.bookable ? (
                  <Button
                    size="sm"
                    variant="accent"
                    className="rounded-lg font-bold"
                    asChild
                  >
                    <Link href={href}>
                      Select <ArrowRight />
                    </Link>
                  </Button>
                ) : (
                  <Badge variant="secondary">
                    {flight.bookable ? "Not enough seats" : flight.status}
                  </Badge>
                )}
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}

export function AirlineLogo({
  name,
  logo,
  className,
}: {
  name: string;
  logo?: string | null;
  className?: string;
}) {
  if (logo) {
    return (
      // Airline logos are external URLs set by moderators, so a plain <img>
      // is used instead of next/image (which needs every host configured).
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={logo}
        alt=""
        className={cn("size-10 rounded-md border object-contain", className)}
      />
    );
  }
  return (
    <span
      aria-hidden
      className={cn(
        "grid size-10 place-items-center rounded-md bg-secondary text-sm font-semibold text-secondary-foreground",
        className,
      )}
    >
      {name.slice(0, 2).toUpperCase()}
    </span>
  );
}
