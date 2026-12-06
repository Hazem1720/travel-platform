import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Clock,
  PlaneLanding,
  PlaneTakeoff,
  Users,
} from "lucide-react";

import { PageHeader } from "@/components/common/page-header";
import { AirlineLogo } from "@/components/flights/flight-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { publicApi } from "@/lib/api/server";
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

      <PageHeader
        title={`${flight.from.code} to ${flight.to.code}`}
        description={`${flight.airline.name} ${flight.flightNumber} · ${localDate(flight.departure.local)}`}
        actions={
          flight.status !== "Scheduled" || !flight.bookable ? (
            <Badge variant="secondary" className="text-sm">
              {flight.status === "Scheduled" ? "Not bookable" : flight.status}
            </Badge>
          ) : undefined
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <Card>
          <CardHeader className="flex flex-row items-center gap-3">
            <AirlineLogo
              name={flight.airline.name}
              logo={flight.airline.logo}
            />
            <div>
              <CardTitle>{flight.airline.name}</CardTitle>
              <CardDescription>
                Flight {flight.flightNumber} · Airline code{" "}
                {flight.airline.code}
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="grid gap-6 sm:grid-cols-2">
            <Stop
              icon={PlaneTakeoff}
              label="Departure"
              time={localTime(flight.departure.local)}
              date={localDate(flight.departure.local)}
              code={flight.from.code}
              name={flight.from.name}
              zone={`${flight.departure.timeZone} (UTC${flight.departure.utcOffset})`}
            />
            <Stop
              icon={PlaneLanding}
              label="Arrival"
              time={
                localTime(flight.arrival.local) + (shift ? ` (${shift})` : "")
              }
              date={localDate(flight.arrival.local)}
              code={flight.to.code}
              name={flight.to.name}
              zone={`${flight.arrival.timeZone} (UTC${flight.arrival.utcOffset})`}
            />
            <p className="flex items-center gap-2 text-sm text-muted-foreground sm:col-span-2">
              <Clock className="size-4" aria-hidden />
              Duration {duration(flight.durationMinutes)}, direct. Times are
              local at each airport.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Cancellation policy</CardTitle>
            <CardDescription>
              Refund of the fare when you cancel, by days before departure.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {tiers.length ? (
              <ul className="divide-y text-sm">
                {tiers.map((tier) => (
                  <li
                    key={tier.daysBefore}
                    className="flex justify-between py-2"
                  >
                    <span>
                      {tier.daysBefore === 0
                        ? "Up to departure day"
                        : `${tier.daysBefore}+ day${tier.daysBefore === 1 ? "" : "s"} before`}
                    </span>
                    <span className="font-medium">
                      {tier.refundPercent}% refund
                    </span>
                  </li>
                ))}
                <li className="flex justify-between py-2 text-muted-foreground">
                  <span>Later than that</span>
                  <span>No refund</span>
                </li>
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">
                This airline gives no refund on cancellation.
              </p>
            )}
            {flight.airline.extraBagPrice != null && (
              <p className="mt-4 text-sm text-muted-foreground">
                Extra bags: {money(flight.airline.extraBagPrice)} each, up to{" "}
                {flight.airline.maxExtraBags} per passenger.
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-xl font-semibold">Cabins</h2>
          <p className="text-sm text-muted-foreground">
            Booking for {passengerSummary(passengers)}
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {flight.cabins.map((cabin) => {
            const enough = cabin.availableSeats >= seatsNeeded;
            return (
              <Card key={cabin._id}>
                <CardHeader>
                  <CardTitle>{cabin.category}</CardTitle>
                  <CardDescription className="text-2xl font-semibold text-foreground tabular-nums">
                    {money(cabin.price)}
                    <span className="text-sm font-normal text-muted-foreground">
                      {" "}
                      per seat
                    </span>
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <ul className="space-y-1.5 text-sm text-muted-foreground">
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
                    <Button className="w-full" asChild>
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
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function Stop({
  icon: Icon,
  label,
  time,
  date,
  code,
  name,
  zone,
}: {
  icon: typeof PlaneTakeoff;
  label: string;
  time: string;
  date: string;
  code: string;
  name: string;
  zone: string;
}) {
  return (
    <div className="space-y-1">
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <Icon className="size-4" aria-hidden /> {label}
      </p>
      <p className="text-3xl font-semibold tabular-nums">{time}</p>
      <p className="text-sm">{date}</p>
      <p className="font-medium">
        {code} · {name}
      </p>
      <p className="text-xs text-muted-foreground">{zone}</p>
    </div>
  );
}
