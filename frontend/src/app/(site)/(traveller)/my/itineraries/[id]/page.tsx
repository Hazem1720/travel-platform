import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarPlus, TriangleAlert } from "lucide-react";

import { EmptyState } from "@/components/common/empty-state";
import { DayEditor } from "@/components/itineraries/day-editor";
import {
  LinkedBookings,
  type BookingLink,
  type Linkable,
} from "@/components/itineraries/linked-bookings";
import { TripActions } from "@/components/itineraries/trip-actions";
import { TripFinder } from "@/components/itineraries/trip-finder";
import {
  AddDayForm,
  TransportCosts,
} from "@/components/itineraries/trip-extras";
import { Button } from "@/components/ui/button";
import { serverApi } from "@/lib/api/server";
import { requireUser } from "@/lib/auth/session";
import { destinationByCity } from "@/lib/destinations";
import { loadAirports } from "@/lib/flights/airports";
import { loadPlaces } from "@/lib/hotels/places";
import type { BudgetSummary } from "@/lib/itineraries/edit";
import {
  CATEGORY_LABELS,
  cityName,
  routeCodes,
  tripDate,
  type BudgetCategory,
  type PublicTrip,
} from "@/lib/itineraries/public";
import { formatAmount } from "@/lib/money";

// Rendering: Dynamic SSR (session).
export const metadata: Metadata = { title: "My itinerary" };

type MyTrip = Omit<PublicTrip, "author" | "budget"> & {
  visibility: "Public" | "Private";
};

/**
 * ITN-01 to ITN-18, ITN-20, ITN-28: one of my trips, to plan. The header
 * band is the same as the shared page, with my controls under it; each day
 * is an editable ticket; the mustard stub keeps the budget in my currency.
 * Every edit goes to the backend and the page re-renders with its numbers.
 */
export default async function MyItineraryPage({
  params,
}: PageProps<"/my/itineraries/[id]">) {
  const user = await requireUser(["user"]);
  const { id } = await params;
  const api = await serverApi();
  const mine = (group: "upcoming" | "past") => ({
    params: { query: { group, page: 1, limit: 10 } },
  });
  const [
    { data, response },
    summaryRes,
    places,
    airports,
    linksRes,
    flightsUp,
    flightsPast,
    hotelsUp,
    hotelsPast,
  ] = await Promise.all([
    api.GET("/api/itineraries/{id}", { params: { path: { id } } }),
    api.GET("/api/itineraries/{id}/budget-summary", {
      params: { path: { id } },
    }),
    loadPlaces(),
    loadAirports(),
    api.GET("/api/itineraries/{id}/bookings", {
      params: { path: { id }, query: { page: 1, limit: 10 } },
    }),
    api.GET("/api/flight-bookings", mine("upcoming")),
    api.GET("/api/flight-bookings", mine("past")),
    api.GET("/api/hotel-bookings", mine("upcoming")),
    api.GET("/api/hotel-bookings", mine("past")),
  ]);
  if (!response.ok || !data) notFound();
  const trip = data as unknown as MyTrip;
  const summary = summaryRes.response.ok
    ? (summaryRes.data as unknown as BudgetSummary)
    : null;

  const days = [...trip.days].sort((a, b) => a.number - b.number);
  const countries = places.map((c) => ({ code: c.code, name: c.name }));
  const tripCities = places
    .filter((c) => trip.countries.includes(c.code))
    .flatMap((c) => c.cities.map((city) => ({ id: city.id, name: city.name })));
  const cities = tripCities.length
    ? tripCities
    : places.flatMap((c) => c.cities.map((x) => ({ id: x.id, name: x.name })));
  const currency = summary?.currency ?? user.preferredCurrency;
  const dayTotals = new Map(
    (summary?.byDay ?? []).map((d) => [d.dayId, d.total] as const),
  );
  const today = new Date().toISOString().slice(0, 10);

  // ITN-27: links on this trip, and my paid bookings that could be linked.
  const links =
    (linksRes.data as unknown as { data: BookingLink[] } | undefined)?.data ?? [];
  const paid = (status: string) =>
    status === "Confirmed" || status === "Completed";
  const linkable: Linkable[] = [
    ...[...(flightsUp.data?.data ?? []), ...(flightsPast.data?.data ?? [])]
      .filter((b) => paid(b.status))
      .map((b) => ({
        type: "flight" as const,
        id: b._id,
        label: `${b.reference ?? "Flight"} · ${b.segments.map((g) => `${g.from} → ${g.to}`).join(", ")}`,
      })),
    ...[...(hotelsUp.data?.data ?? []), ...(hotelsPast.data?.data ?? [])]
      .filter((b) => paid(b.status))
      .map((b) => ({
        type: "hotel" as const,
        id: b._id,
        label: `${b.reference ?? "Stay"} · ${b.hotelName}, ${b.checkIn} to ${b.checkOut}`,
      })),
  ];
  const groups = (summary?.cityGroups ?? trip.cityGroups ?? []).map((g) => ({
    cityId: g.cityId,
    fromDay: g.fromDay,
    toDay: g.toDay,
  }));
  const categories = Object.keys(CATEGORY_LABELS) as BudgetCategory[];

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" asChild className="-ml-2">
        <Link href="/my/itineraries">
          <ArrowLeft /> My trips
        </Link>
      </Button>

      <header className="overflow-hidden rounded-[22px] bg-chrome text-chrome-foreground">
        <div className="space-y-3 px-6 pt-7 pb-8 sm:px-8">
          <p className="font-heading text-[clamp(1.6rem,4vw,2.6rem)] leading-none font-extrabold">
            {days.length
              ? routeCodes(days.map((d) => d.cityId))
              : trip.countries.join(" · ")}
          </p>
          <h1 className="max-w-3xl text-[clamp(1.8rem,3.4vw,2.9rem)] leading-[1.05] font-extrabold text-balance">
            {trip.title}
          </h1>
          <p className="font-semibold text-chrome-muted">
            {days.length} day{days.length === 1 ? "" : "s"} · from{" "}
            {tripDate(trip.startDate)}
            {days.length > 1 && ` to ${tripDate(days.at(-1)!.date)}`}
            {trip.clonedFrom &&
              ` · copied from a trip by ${trip.clonedFrom.authorName}`}
          </p>
        </div>
        <div aria-hidden className="h-2.5 livery-band" />
      </header>

      <TripActions
        trip={{
          _id: trip._id,
          title: trip.title,
          countries: trip.countries,
          startDate: trip.startDate,
          visibility: trip.visibility,
        }}
        countries={countries}
        today={today}
      />

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
        <section aria-labelledby="days-title" className="space-y-4">
          <h2
            id="days-title"
            className="text-[clamp(1.5rem,2.6vw,2rem)] font-extrabold"
          >
            Day by day
          </h2>
          {days.length === 0 && (
            <EmptyState
              icon={CalendarPlus}
              title="No days yet"
              description="Add the first day below and pick its city. Each next day takes the following date."
            />
          )}
          <ol className="grid gap-4">
            {days.map((day) => {
              const t = dayTotals.get(day._id);
              return (
                <li key={day._id}>
                  <DayEditor
                    itineraryId={trip._id}
                    day={day}
                    dayCount={days.length}
                    cities={cities}
                    currency={currency}
                    dayTotal={t ? formatAmount(t, currency) : null}
                  />
                </li>
              );
            })}
          </ol>
          <AddDayForm
            itineraryId={trip._id}
            cities={cities}
            lastCityId={days.at(-1)?.cityId ?? null}
            dayCount={days.length}
          />
          <TripFinder
            itineraryId={trip._id}
            groups={groups}
            airports={airports}
          />
        </section>

        <aside className="grid gap-6 lg:sticky lg:top-24">
          <section
            aria-labelledby="budget-title"
            className="grid gap-4 rounded-[22px] bg-accent p-6 text-accent-foreground"
          >
            <h2 id="budget-title" className="sr-only">
              Budget
            </h2>
            {summary ? (
              <>
                <div>
                  <p className="font-mono text-[11px] font-semibold tracking-[0.12em] uppercase opacity-70">
                    Trip budget
                  </p>
                  <p className="mt-1 font-heading text-[2rem] leading-tight font-extrabold tabular-nums">
                    {formatAmount(summary.total, summary.currency)}
                  </p>
                  <p className="mt-1 text-sm font-semibold opacity-80">
                    In {summary.currency}, at the rates of{" "}
                    {tripDate(summary.rateDate)}.
                  </p>
                  {summary.ratesAreOld && (
                    <p className="mt-2 flex gap-2 rounded-xl bg-stub-ink/10 px-3 py-2 text-sm font-semibold">
                      <TriangleAlert
                        className="mt-0.5 size-4 shrink-0"
                        aria-hidden
                      />
                      Today&apos;s rates could not be fetched; these are the
                      last saved ones.
                    </p>
                  )}
                </div>
                <ul className="grid gap-2 border-t-[2.5px] border-dashed border-current/30 pt-4 text-sm">
                  {categories.map((c) => (
                    <li key={c} className="flex justify-between gap-3">
                      <span className="font-semibold">
                        {CATEGORY_LABELS[c]}
                      </span>
                      <span className="font-mono tabular-nums">
                        {formatAmount(
                          summary.byCategory[c] ?? 0,
                          summary.currency,
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="text-sm font-semibold">
                Exchange rates are not available right now, so the budget total
                cannot be shown. Your entries are saved.
              </p>
            )}
          </section>

          {summary && summary.cityGroups.length > 0 && (
            <section
              aria-labelledby="cities-title"
              className="rounded-[20px] border bg-card p-5 text-card-foreground"
            >
              <h2
                id="cities-title"
                className="font-sans text-lg font-bold tracking-normal"
              >
                Cities
              </h2>
              <ul className="mt-3 divide-y divide-dashed text-sm">
                {summary.cityGroups.map((g) => (
                  <li
                    key={`${g.cityId}-${g.fromDay}`}
                    className="flex items-center justify-between gap-3 py-2.5"
                  >
                    <span>
                      <span className="flex items-baseline gap-2">
                        <b className="font-heading text-base font-extrabold">
                          {destinationByCity(g.cityId)?.code ?? ""}
                        </b>
                        <span className="font-semibold">
                          {cityName(g.cityId)}
                        </span>
                      </span>
                      <span className="font-mono text-xs text-muted-foreground tabular-nums">
                        {g.fromDay === g.toDay
                          ? `Day ${g.fromDay}`
                          : `Days ${g.fromDay}–${g.toDay}`}{" "}
                        · {g.dayCount} day{g.dayCount === 1 ? "" : "s"}
                      </span>
                    </span>
                    <span className="font-mono tabular-nums">
                      {formatAmount(g.budgetSubtotal, summary.currency)}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <LinkedBookings
            itineraryId={trip._id}
            links={links}
            linkable={linkable}
            days={days.map((d) => ({ _id: d._id, number: d.number }))}
          />

          <TransportCosts
            itineraryId={trip._id}
            costs={trip.transportCosts}
            cities={cities}
            days={days.map((d) => ({
              _id: d._id,
              number: d.number,
              cityId: d.cityId,
            }))}
            currency={currency}
          />
        </aside>
      </div>
    </div>
  );
}
