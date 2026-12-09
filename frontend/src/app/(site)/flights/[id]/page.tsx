import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Clock,
  Users,
} from "lucide-react";

import { AirlineLogo } from "@/components/flights/flight-card";
import { Barcode, FlightPass } from "@/components/flights/flight-pass";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { publicApi } from "@/lib/api/server";
import { routeBars } from "@/lib/barcode";
import {
  dayShift,
  duration,
  localDate,
  localTime,
  money,
  passengerSummary,
} from "@/lib/flights/format";
import { bookHref, parseFlightSearch } from "@/lib/flights/search";

// Rendering: Dynamic SSR: seats remaining change every minute.

async function loadFlight(id: string) {
  const { data, response } = await publicApi.GET("/api/flights/{id}", {
    params: { path: { id } },
  });
  // 404, or an id that is not a valid ObjectId (400).
  if (!response.ok || !data) notFound();
  return data;
}

export async function generateMetadata({
  params,
}: PageProps<"/flights/[id]">): Promise<Metadata> {
  const { id } = await params;
  const { data } = await publicApi.GET("/api/flights/{id}", {
    params: { path: { id } },
  });
  return {
    title: data
      ? `${data.flightNumber}: ${data.from.code} to ${data.to.code}`
      : "Flight details",
  };
}

/** FLT-17: everything about one flight, then pick a cabin to book. */
export default async function FlightDetailsPage({
  params,
  searchParams,
}: PageProps<"/flights/[id]">) {
  const { id } = await params;
  const flight = await loadFlight(id);
  // Passenger counts carried over from the search (default: 1 adult).
  const passengers = parseFlightSearch(await searchParams);
  const seatsNeeded = passengers.adults + passengers.children;
  const shift = dayShift(flight.departure.local, flight.arrival.local);
  const tiers = [...flight.cancellationTiers].sort(
    (a, b) => b.daysBefore - a.daysBefore,
  );

  const lowest = Math.min(...flight.cabins.map((c) => c.price));
  const notice =
    flight.status !== "Scheduled" || !flight.bookable
      ? flight.status === "Scheduled"
        ? "Not bookable"
        : flight.status
      : null;

  return (
    <div className="space-y-8">
      <Button variant="ghost" size="sm" asChild className="-ml-2">
        <Link
          href={`/flights?${new URLSearchParams({
            from: flight.from.code,
            to: flight.to.code,
            date: flight.departureDate,
            adults: String(passengers.adults),
            children: String(passengers.children),
            infants: String(passengers.infants),
          })}`}
        >
          <ArrowLeft /> Flights on this day
        </Link>
      </Button>

      <h1 className="sr-only">
        {flight.airline.name} {flight.flightNumber}: {flight.from.code} to{" "}
        {flight.to.code}
      </h1>

      <FlightPass
        head={
          <>
            <AirlineLogo
              name={flight.airline.name}
              logo={flight.airline.logo}
            />
            <span className="min-w-0">
              <span className="block truncate font-bold">
                {flight.airline.name}
              </span>
              <span className="font-mono text-xs font-semibold tracking-[0.08em] text-muted-foreground uppercase">
                Flight {flight.flightNumber} · {flight.airline.code}
              </span>
            </span>
          </>
        }
        headRight={
          notice ? (
            <Badge variant="secondary" className="text-sm">
              {notice}
            </Badge>
          ) : (
            <span className="font-mono text-xs font-semibold tracking-[0.08em] text-muted-foreground uppercase">
              {localDate(flight.departure.local)}
            </span>
          )
        }
        from={{ code: flight.from.code, name: flight.from.name }}
        to={{ code: flight.to.code, name: flight.to.name }}
        cells={[
          {
            label: "Departs",
            value: (
              <span className="font-mono tabular-nums">
                {localTime(flight.departure.local)}
              </span>
            ),
            sub: `${flight.departure.timeZone} (UTC${flight.departure.utcOffset})`,
          },
          {
            label: "Arrives",
            value: (
              <span className="font-mono tabular-nums">
                {localTime(flight.arrival.local)}
                {shift && (
                  <sup className="ml-0.5 text-xs font-bold text-primary">
                    {shift}
                  </sup>
                )}
              </span>
            ),
            sub: `${localDate(flight.arrival.local)} · UTC${flight.arrival.utcOffset}`,
          },
          {
            label: "Duration",
            value: duration(flight.durationMinutes),
            sub: "Direct",
          },
          {
            label: "Booking for",
            value: passengerSummary(passengers),
            sub: "Local times at each airport",
          },
        ]}
        stub={
          <>
            <div>
              <p className="font-mono text-[11px] font-semibold tracking-[0.12em] uppercase opacity-70">
                Fares from
              </p>
              <p className="font-heading text-[2rem] leading-none font-extrabold">
                {money(lowest)}
              </p>
              <p className="mt-1 text-sm font-semibold opacity-80">
                per seat, {flight.cabins.length} cabin
                {flight.cabins.length === 1 ? "" : "s"}
              </p>
            </div>
            <Barcode
              bars={routeBars(flight.flightNumber + flight.departureDate, 40)}
              className="max-lg:hidden"
            />
            <Link
              href="#cabins"
              className="inline-flex h-13 w-full items-center justify-center gap-2 rounded-2xl bg-stub-ink text-base font-bold text-chrome-foreground transition-transform hover:-translate-y-0.5"
            >
              Choose a cabin <ArrowDown className="size-5" />
            </Link>
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
        <section
          aria-labelledby="policy-title"
          className="rounded-[20px] border bg-card p-6 text-card-foreground"
        >
          <h2
            id="policy-title"
            className="text-xl leading-tight font-extrabold"
          >
            Cancellation policy
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Refund of the fare when you cancel, by days before departure.
          </p>
          {tiers.length ? (
            <ul className="mt-4 divide-y divide-dashed border-y border-dashed text-sm">
              {tiers.map((tier) => (
                <li
                  key={tier.daysBefore}
                  className="flex items-center justify-between py-2.5"
                >
                  <span>
                    {tier.daysBefore === 0
                      ? "Up to departure day"
                      : `${tier.daysBefore}+ day${tier.daysBefore === 1 ? "" : "s"} before`}
                  </span>
                  <span className="font-mono font-bold tabular-nums">
                    {tier.refundPercent}% back
                  </span>
                </li>
              ))}
              <li className="flex justify-between py-2.5 text-muted-foreground">
                <span>Later than that</span>
                <span className="font-mono">No refund</span>
              </li>
            </ul>
          ) : (
            <p className="mt-4 text-sm text-muted-foreground">
              This airline gives no refund on cancellation.
            </p>
          )}
        </section>
        <section
          aria-labelledby="bags-title"
          className="rounded-[20px] border bg-card p-6 text-card-foreground"
        >
          <h2 id="bags-title" className="text-xl leading-tight font-extrabold">
            Bags and times
          </h2>
          <ul className="mt-4 grid gap-3 text-sm">
            <li className="flex gap-3">
              <Briefcase
                className="mt-0.5 size-4 shrink-0 text-primary"
                aria-hidden
              />
              <span>
                Each cabin includes free checked bags (see below).
                {flight.airline.extraBagPrice != null &&
                  ` Extra bags are ${money(flight.airline.extraBagPrice)} each, up to ${flight.airline.maxExtraBags} per passenger.`}
              </span>
            </li>
            <li className="flex gap-3">
              <Clock
                className="mt-0.5 size-4 shrink-0 text-primary"
                aria-hidden
              />
              <span>
                Times are local at each airport: departure in{" "}
                {flight.departure.timeZone}, arrival in{" "}
                {flight.arrival.timeZone}.
              </span>
            </li>
          </ul>
        </section>
      </div>

      <section
        id="cabins"
        aria-labelledby="cabins-title"
        className="scroll-mt-24 space-y-4"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2
            id="cabins-title"
            className="text-[clamp(1.5rem,2.6vw,2rem)] font-extrabold"
          >
            Cabins
          </h2>
          <p className="text-sm text-muted-foreground">
            Booking for {passengerSummary(passengers)}
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {flight.cabins.map((cabin) => {
            const enough = cabin.availableSeats >= seatsNeeded;
            return (
              <article
                key={cabin._id}
                className="grid grid-rows-[auto_1fr] overflow-hidden rounded-[20px] border bg-card text-card-foreground"
              >
                <header className="flex items-center justify-between bg-chrome px-5 py-3.5 text-chrome-foreground">
                  <h3 className="font-bold">{cabin.category}</h3>
                  <span className="font-mono text-[11px] font-semibold tracking-[0.1em] uppercase opacity-80">
                    {cabin.availableSeats} left
                  </span>
                </header>
                <div className="grid content-between gap-4 p-5">
                  <div>
                    <p className="font-heading text-2xl font-extrabold tabular-nums">
                      {money(cabin.price)}
                    </p>
                    <p className="text-sm text-muted-foreground">per seat</p>
                  </div>
                  <ul className="space-y-1.5 border-t border-dashed pt-3 text-sm text-muted-foreground">
                    <li className="flex items-center gap-2">
                      <Users className="size-4" aria-hidden />
                      {cabin.availableSeats} of {cabin.totalSeats} seats left
                    </li>
                    <li className="flex items-center gap-2">
                      <Briefcase className="size-4" aria-hidden />
                      {cabin.freeBags} free bag
                      {cabin.freeBags === 1 ? "" : "s"}, up to{" "}
                      {cabin.maxKgPerBag} kg each
                    </li>
                  </ul>
                  {flight.bookable && enough ? (
                    <Button className="w-full" variant="accent" asChild>
                      <Link
                        href={bookHref(passengers, flight._id, cabin.category)}
                      >
                        Book {cabin.category} <ArrowRight />
                      </Link>
                    </Button>
                  ) : (
                    <Button className="w-full" variant="secondary" disabled>
                      {flight.bookable ? "Not enough seats" : "Not bookable"}
                    </Button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
