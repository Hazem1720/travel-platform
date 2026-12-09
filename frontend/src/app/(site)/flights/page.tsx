import type { Metadata } from "next";
import Link from "next/link";
import { PlaneTakeoff } from "lucide-react";

import { EmptyState } from "@/components/common/empty-state";
import { PageHeader } from "@/components/common/page-header";
import { Pagination } from "@/components/common/pagination";
import { FlightCard } from "@/components/flights/flight-card";
import { FlightFilters } from "@/components/flights/flight-filters";
import { FlightSearchForm } from "@/components/flights/flight-search-form";
import { RouteBanner } from "@/components/flights/route-banner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api/errors";
import { publicApi } from "@/lib/api/server";
import type { Schema } from "@/lib/api/types";
import {
  duration,
  localDate,
  localTime,
  passengerSummary,
} from "@/lib/flights/format";
import {
  bookHref,
  isComplete,
  parseFlightSearch,
  priceRangeError,
  searchHref,
  toApiQuery,
  type CabinCategory,
  type FlightSearch,
} from "@/lib/flights/search";

// Rendering: Dynamic SSR: results depend on the search in the URL (?from=CAI&to=DXB&date=...).
export const metadata: Metadata = { title: "Search flights" };

type Airport = Schema<"AirportDto">;
type FlightPage = Schema<"FlightOptionListDto">;

/** Every airport for the "From" and "To" suggestions (10 per page). */
async function loadAirports(): Promise<Airport[]> {
  const first = await publicApi.GET("/api/airports", {
    params: { query: { page: 1, limit: 10, sort: "code:asc" } },
  });
  if (!first.data) return [];
  const pages = Math.min(first.data.meta.totalPages, 30);
  const rest = await Promise.all(
    Array.from({ length: pages - 1 }, (_, i) =>
      publicApi.GET("/api/airports", {
        params: { query: { page: i + 2, limit: 10, sort: "code:asc" } },
      }),
    ),
  );
  return [first, ...rest].flatMap((r) => r.data?.data ?? []);
}

export default async function SearchFlightsPage({
  searchParams,
}: PageProps<"/flights">) {
  const search = parseFlightSearch(await searchParams);
  const today = new Date().toISOString().slice(0, 10);
  const airports = await loadAirports();
  const complete = isComplete(search);
  const filterError = complete ? priceRangeError(search) : null;

  let result: Schema<"FlightSearchResultDto"> | null = null;
  let apiError: ApiError | null = null;
  if (complete && !filterError) {
    const { data, error, response } = await publicApi.GET(
      "/api/flights/search",
      { params: { query: toApiQuery(search) } },
    );
    if (response.ok && data) result = data;
    else apiError = new ApiError(response.status, error);
  }

  const roundTrip = Boolean(search.returnDate);
  const passengers = search.adults + search.children;

  return (
    <div className="space-y-6">
      {complete ? (
        <h1 className="sr-only">Search flights</h1>
      ) : (
        <PageHeader
          title="Search flights"
          description="Times are always shown in each airport's local time."
        />
      )}
      {!complete && (
        <FlightSearchForm search={search} airports={airports} today={today} />
      )}

      {!complete ? (
        <EmptyState
          icon={PlaneTakeoff}
          title="Where are you flying?"
          description="Choose the departure and arrival airports and a date to see the flights. Add a return date for a round trip."
        />
      ) : (
        <section className="space-y-5" aria-label="Results">
          <RouteBanner
            from={search.from}
            to={search.to}
            roundTrip={roundTrip}
            summary={
              <>
                {localDate(search.date)}
                {roundTrip && ` to ${localDate(search.returnDate)}`} ·{" "}
                {passengerSummary(search)}
                {search.cabin && ` · ${search.cabin}`}
              </>
            }
          >
            {/* After a search the results lead; the full form folds away
                behind "Change search" in the route band. */}
            <FlightSearchForm
              search={search}
              airports={airports}
              today={today}
            />
          </RouteBanner>

          <FlightFilters search={search} error={filterError} />

          {apiError && <SearchError error={apiError} />}

          {result &&
            (roundTrip ? (
              <RoundTrip
                search={search}
                outbound={result.data.length ? result : null}
                returns={result.returnFlights}
                message={result.message}
                passengers={passengers}
              />
            ) : (
              <FlightList
                list={result}
                message={result.message}
                search={search}
                passengers={passengers}
                selectHref={(flight, cabin) => bookHref(search, flight, cabin)}
                pageHref={(page) => searchHref(search, { page })}
              />
            ))}
        </section>
      )}
    </div>
  );
}

function SearchError({ error }: { error: ApiError }) {
  const fields = Object.values(error.fieldErrors).flat();
  return (
    <Alert variant="destructive">
      <AlertTitle>{error.message}</AlertTitle>
      {fields.length > 0 && (
        <AlertDescription>
          <ul className="list-disc pl-4">
            {fields.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        </AlertDescription>
      )}
    </Alert>
  );
}

function FlightList({
  list,
  message,
  search,
  passengers,
  selectHref,
  pageHref,
  onlyCabin,
  pageLabel,
}: {
  list: FlightPage;
  message?: string | null;
  search: FlightSearch;
  passengers: number;
  selectHref: (flightId: string, cabin: CabinCategory) => string;
  pageHref: (page: number) => string;
  onlyCabin?: FlightSearch["cabin"];
  pageLabel?: string;
}) {
  if (!list.data.length) {
    return (
      <EmptyState
        title={message || "No flights found"}
        description="Try another date, fewer passengers, another cabin or a wider price range."
      />
    );
  }
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        {list.meta.total} flight{list.meta.total === 1 ? "" : "s"} found. Prices
        are the total for {passengerSummary(search)}.
      </p>
      {list.data.map((flight) => (
        <FlightCard
          key={flight._id}
          flight={flight}
          passengers={passengers}
          onlyCabin={onlyCabin || undefined}
          detailsHref={`/flights/${flight._id}?${new URLSearchParams({
            adults: String(search.adults),
            children: String(search.children),
            infants: String(search.infants),
          })}`}
          selectHref={(cabin) => selectHref(flight._id, cabin)}
        />
      ))}
      <Pagination
        page={list.meta.page}
        totalPages={list.meta.totalPages}
        href={pageHref}
        label={pageLabel}
      />
    </div>
  );
}

/**
 * FLT-12 (a): pick the flight out first (that also fixes the cabin), then the
 * flight back in the same cabin. Both choices live in the URL (?out=&cabin=).
 */
async function RoundTrip({
  search,
  outbound,
  returns,
  message,
  passengers,
}: {
  search: FlightSearch;
  outbound: FlightPage | null;
  returns: FlightPage | null;
  message: string | null;
  passengers: number;
}) {
  if (!search.out || !search.cabin) {
    return (
      <div className="space-y-4">
        <StepTitle step={1} title="Choose your flight out" />
        {outbound ? (
          <FlightList
            list={outbound}
            search={search}
            passengers={passengers}
            selectHref={(flight, cabin) =>
              searchHref(search, { out: flight, cabin, returnPage: 1 })
            }
            pageHref={(page) => searchHref(search, { page })}
            pageLabel="Outbound pages"
          />
        ) : (
          <EmptyState
            title={message || "No flights found"}
            description="There is no flight out on this date for your search. Try another date."
          />
        )}
      </div>
    );
  }

  const { data: chosen } = await publicApi.GET("/api/flights/{id}", {
    params: { path: { id: search.out } },
  });
  const cabin = search.cabin;

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <StepTitle step={1} title="Your flight out" />
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-secondary p-4 ring-2 ring-primary">
          {chosen ? (
            <p className="text-sm">
              <span className="font-medium">
                {chosen.airline.name} {chosen.flightNumber}
              </span>{" "}
              · {chosen.from.code} {localTime(chosen.departure.local)} →{" "}
              {chosen.to.code} {localTime(chosen.arrival.local)} ·{" "}
              {duration(chosen.durationMinutes)} · {cabin}
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">
              The chosen flight is no longer available.
            </p>
          )}
          <Button variant="outline" size="sm" asChild>
            <Link href={searchHref(search, { out: "", returnPage: 1 })}>
              Change
            </Link>
          </Button>
        </div>
      </div>

      <div className="space-y-4">
        <StepTitle step={2} title={`Choose your flight back (${cabin})`} />
        {returns ? (
          <FlightList
            list={returns}
            search={search}
            passengers={passengers}
            onlyCabin={cabin}
            selectHref={(flight, c) => bookHref(search, search.out, c, flight)}
            pageHref={(page) => searchHref(search, { returnPage: page })}
            pageLabel="Return pages"
          />
        ) : (
          <EmptyState title="No flights back found" />
        )}
      </div>
    </div>
  );
}

function StepTitle({ step, title }: { step: number; title: string }) {
  return (
    <h3 className="flex items-center gap-2 font-semibold">
      <span className="grid size-6 place-items-center rounded-full bg-primary text-xs text-primary-foreground">
        {step}
      </span>
      {title}
    </h3>
  );
}
