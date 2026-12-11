import type { Metadata } from "next";
import { BedDouble } from "lucide-react";

import { EmptyState } from "@/components/common/empty-state";
import { PageHeader } from "@/components/common/page-header";
import { Pagination } from "@/components/common/pagination";
import { HotelCard } from "@/components/hotels/hotel-card";
import { HotelFilters } from "@/components/hotels/hotel-filters";
import { HotelSearchForm } from "@/components/hotels/hotel-search-form";
import { RoomPickDemo } from "@/components/hotels/room-pick-demo";
import { StayBanner } from "@/components/hotels/stay-banner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { ApiError } from "@/lib/api/errors";
import { publicApi } from "@/lib/api/server";
import type { Schema } from "@/lib/api/types";
import { countryOf, loadPlaces, placeName } from "@/lib/hotels/places";
import {
  isComplete,
  isCountry,
  nightsBetween,
  parseHotelSearch,
  plural,
  searchError,
  searchHref,
  stayDate,
  stayParams,
  toApiQuery,
} from "@/lib/hotels/search";
import { PLATFORM_CURRENCY_NAME } from "@/lib/money";

// Rendering: Dynamic SSR: results depend on the search in the URL.
export const metadata: Metadata = { title: "Search hotels" };

type HotelPage = Schema<"HotelSearchPageDto">;

/** HTL-11, HTL-12: search hotels by place, dates, guests and rooms. */
export default async function SearchHotelsPage({
  searchParams,
}: PageProps<"/hotels">) {
  const search = parseHotelSearch(await searchParams);
  const today = new Date().toISOString().slice(0, 10);
  const countries = await loadPlaces();
  const complete = isComplete(search);
  const inputError = complete ? searchError(search, today) : null;

  let result: HotelPage | null = null;
  let apiError: ApiError | null = null;
  if (complete && !inputError) {
    const { data, error, response } = await publicApi.GET(
      "/api/hotels/search",
      { params: { query: toApiQuery(search) } },
    );
    if (response.ok && data) result = data;
    else apiError = new ApiError(response.status, error);
  }

  const place = placeName(countries, search.where) ?? search.where;
  const region = isCountry(search.where)
    ? "Anywhere in the country"
    : (countryOf(countries, search.where) ?? "");
  const nights = nightsBetween(search.checkIn, search.checkOut);
  const form = (
    <HotelSearchForm search={search} countries={countries} today={today} />
  );

  if (!complete) {
    return (
      <div className="space-y-6">
        <PageHeader
          band
          title="Search hotels"
          description="Prices are per night for the cheapest room free for your whole stay."
        />
        {form}
        {/* The empty ticket (DESIGN.md, Empty state), with a short demo of
            what comes after the search: picking rooms by the night. */}
        <section
          aria-labelledby="how-title"
          className="grid items-center gap-8 overflow-hidden rounded-[20px] border-2 border-dashed bg-card p-6 text-card-foreground sm:p-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]"
        >
          <div className="space-y-3">
            <span className="grid size-12 place-items-center rounded-full bg-secondary text-secondary-foreground">
              <BedDouble className="size-5" aria-hidden />
            </span>
            <h2
              id="how-title"
              className="font-sans text-xl leading-snug font-bold tracking-normal text-balance"
            >
              Where are you staying?
            </h2>
            <p className="max-w-sm text-pretty text-muted-foreground">
              Choose a city or a country and your dates. You will see every
              hotel with rooms free for each night, then tick the exact rooms
              you want and see the total for your stay.
            </p>
            <p className="font-mono text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
              Example stay · 3 nights
            </p>
          </div>
          {/* The demo runs off the panel's foot, so the room card reads as
              the picker continuing below, not a picture pasted in. */}
          <div className="-mb-6 self-end sm:-mb-8">
            <RoomPickDemo />
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="sr-only">Hotels in {place}</h1>
      <section className="space-y-5" aria-label="Results">
        <StayBanner
          place={place}
          region={region}
          summary={
            <>
              {nights > 0
                ? `${stayDate(search.checkIn)} to ${stayDate(search.checkOut)} · ${plural(nights, "night")}`
                : `${search.checkIn} to ${search.checkOut}`}{" "}
              · {plural(search.guests, "guest")} ·{" "}
              {plural(search.rooms, "room")}
            </>
          }
        >
          {form}
        </StayBanner>

        <HotelFilters
          search={search}
          error={inputError?.includes("price") ? inputError : null}
        />

        {inputError && !inputError.includes("price") && (
          <Alert variant="destructive">
            <AlertTitle>Check your search</AlertTitle>
            <AlertDescription>{inputError}</AlertDescription>
          </Alert>
        )}
        {apiError && <SearchError error={apiError} />}

        {result &&
          (result.data.length ? (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                {plural(result.meta.total, "hotel")} with{" "}
                {search.rooms === 1 ? "a room" : `${search.rooms} rooms`} free
                for every night. Prices are in {PLATFORM_CURRENCY_NAME}.
              </p>
              {result.data.map((hotel) => (
                <HotelCard
                  key={hotel.id}
                  hotel={hotel}
                  nights={nights}
                  place={placeName(countries, hotel.cityId) ?? hotel.cityId}
                  href={`/hotels/${hotel.id}?${stayParams(search)}`}
                />
              ))}
              <Pagination
                page={result.meta.page}
                totalPages={result.meta.totalPages}
                href={(page) => searchHref(search, { page })}
              />
            </div>
          ) : (
            <EmptyState
              title={`No hotels free in ${place} for these dates`}
              description="Try other dates, fewer rooms, or a wider price range or rating."
            />
          ))}
      </section>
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
