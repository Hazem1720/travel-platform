import type { Metadata } from "next";
import Link from "next/link";
import { Map as MapIcon, Search } from "lucide-react";

import { EmptyState } from "@/components/common/empty-state";
import { FormField } from "@/components/common/form-field";
import { NativeSelect } from "@/components/common/native-select";
import { PageHeader } from "@/components/common/page-header";
import { Pagination } from "@/components/common/pagination";
import { TripCard } from "@/components/itineraries/trip-card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ApiError } from "@/lib/api/errors";
import { publicApi } from "@/lib/api/server";
import { loadPlaces } from "@/lib/hotels/places";
import {
  cityName,
  initials,
  routeCodes,
  tripDate,
  type PublicTripPage,
} from "@/lib/itineraries/public";

// Rendering: Dynamic SSR: search depends on the URL.
export const metadata: Metadata = { title: "Public itineraries" };

const tile =
  "h-11 rounded-xl border-transparent bg-muted px-4 font-semibold shadow-none dark:bg-muted";

type Params = Record<string, string | string[] | undefined>;

function one(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
}

function days(value: string): number | undefined {
  const n = Number(value);
  return value !== "" && Number.isInteger(n) && n >= 1 ? n : undefined;
}

/**
 * ITN-21: everyone's shared trips. Search by a word in the title, country
 * or city, narrow by place and length, and open one to read or copy it. A
 * plain GET form: every search is a link and works without JavaScript.
 */
export default async function PublicItinerariesPage({
  searchParams,
}: PageProps<"/itineraries">) {
  const params: Params = await searchParams;
  const q = {
    keyword: one(params.keyword),
    where: one(params.where),
    minDays: one(params.minDays),
    maxDays: one(params.maxDays),
    page: Math.max(1, Number(one(params.page)) || 1),
  };
  const min = days(q.minDays);
  const max = days(q.maxDays);
  const rangeError =
    min !== undefined && max !== undefined && min > max
      ? "The shortest trip cannot be longer than the longest."
      : null;
  const isCountry = /^[A-Z]{2}$/.test(q.where);

  const countries = await loadPlaces();
  let result: PublicTripPage | null = null;
  let apiError: ApiError | null = null;
  if (!rangeError) {
    const { data, error, response } = await publicApi.GET(
      "/api/itineraries/public/search",
      {
        params: {
          query: {
            keyword: q.keyword || undefined,
            country: isCountry ? q.where : undefined,
            city: !isCountry && q.where ? q.where : undefined,
            minDays: min,
            maxDays: max,
            page: q.page,
            limit: 9,
          },
        },
      },
    );
    if (response.ok && data) result = data as unknown as PublicTripPage;
    else apiError = new ApiError(response.status, error);
  }

  const filtered = Boolean(q.keyword || q.where || min || max);
  const pageHref = (page: number) => {
    const query = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...q, page })) {
      if (v !== "" && !(k === "page" && v === 1)) query.set(k, String(v));
    }
    return `/itineraries?${query}`;
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Trips people shared"
        description="Day-by-day plans with their budgets. Open one to read it, or copy it to your account and make it yours."
      />

      <form
        action="/itineraries"
        method="get"
        role="search"
        className="grid grid-cols-2 gap-x-3 gap-y-4 rounded-[20px] border bg-card p-4 sm:p-5 lg:grid-cols-[1.6fr_1.2fr_0.7fr_0.7fr_auto] lg:items-end lg:gap-4"
      >
        <FormField
          label="Search"
          htmlFor="keyword"
          className="col-span-2 lg:col-span-1"
        >
          <Input
            id="keyword"
            name="keyword"
            type="search"
            defaultValue={q.keyword}
            placeholder="A title, country or city"
            className={tile}
          />
        </FormField>
        <FormField
          label="Where"
          htmlFor="where"
          className="col-span-2 lg:col-span-1"
        >
          <NativeSelect
            id="where"
            name="where"
            defaultValue={q.where}
            className={tile}
          >
            <option value="">Anywhere</option>
            {countries.map((country) => (
              <optgroup key={country.code} label={country.name}>
                <option value={country.code}>All of {country.name}</option>
                {country.cities.map((city) => (
                  <option key={city.id} value={city.id}>
                    {city.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </NativeSelect>
        </FormField>
        <FormField
          label="Days from"
          htmlFor="minDays"
          errors={rangeError ? [rangeError] : undefined}
        >
          <Input
            id="minDays"
            name="minDays"
            type="number"
            min={1}
            inputMode="numeric"
            defaultValue={q.minDays}
            placeholder="Any"
            aria-invalid={!!rangeError}
            className={`${tile} tabular-nums`}
          />
        </FormField>
        <FormField label="Days to" htmlFor="maxDays">
          <Input
            id="maxDays"
            name="maxDays"
            type="number"
            min={1}
            inputMode="numeric"
            defaultValue={q.maxDays}
            placeholder="Any"
            aria-invalid={!!rangeError}
            className={`${tile} tabular-nums`}
          />
        </FormField>
        <Button
          type="submit"
          className="col-span-2 h-11 rounded-xl px-5 font-bold lg:col-span-1"
        >
          <Search /> Search
        </Button>
      </form>

      {apiError && (
        <Alert variant="destructive">
          <AlertTitle>{apiError.message}</AlertTitle>
          {Object.values(apiError.fieldErrors).flat().length > 0 && (
            <AlertDescription>
              {Object.values(apiError.fieldErrors).flat().join(" ")}
            </AlertDescription>
          )}
        </Alert>
      )}

      {result &&
        (result.data.length ? (
          <section aria-label="Shared trips" className="space-y-5">
            <p className="text-sm text-muted-foreground">
              {result.meta.total} shared trip
              {result.meta.total === 1 ? "" : "s"}
              {filtered ? " match your search" : ""}.
            </p>
            <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {result.data.map((trip, i) => (
                <li key={trip._id}>
                  <TripCard
                    href={`/itineraries/${trip._id}`}
                    route={routeCodes(trip.cities)}
                    days={trip.dayCount}
                    title={trip.title}
                    line={[...new Set(trip.cities)].map(cityName).join(", ")}
                    author={trip.author.name}
                    initials={initials(trip.author.name)}
                    figure={tripDate(trip.startDate)}
                    tone={i}
                  />
                </li>
              ))}
            </ul>
            <Pagination
              page={result.meta.page}
              totalPages={result.meta.totalPages}
              href={pageHref}
            />
          </section>
        ) : (
          <EmptyState
            icon={MapIcon}
            title={
              filtered
                ? "No shared trips match"
                : "Nobody has shared a trip yet"
            }
            description={
              filtered
                ? "Try another word, a wider place or any length."
                : "Plan a trip and set it to Public to be the first one here."
            }
            action={
              filtered ? (
                <Button variant="outline" asChild>
                  <Link href="/itineraries">Clear the search</Link>
                </Button>
              ) : (
                <Button asChild>
                  <Link href="/my/itineraries">Plan a trip</Link>
                </Button>
              )
            }
          />
        ))}
    </div>
  );
}
