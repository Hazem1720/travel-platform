"use client";

import { useState } from "react";
import { BedDouble, Loader2, Plane, Search } from "lucide-react";

import { EmptyState } from "@/components/common/empty-state";
import { FormField } from "@/components/common/form-field";
import { NativeSelect } from "@/components/common/native-select";
import { FlightCard } from "@/components/flights/flight-card";
import { HotelCard } from "@/components/hotels/hotel-card";
import { Alert, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api, errorMessage, unwrap } from "@/lib/api/client";
import type { Schema } from "@/lib/api/types";
import { bookHref, type CabinCategory } from "@/lib/flights/search";
import { nightsBetween, plural, stayParams } from "@/lib/hotels/search";
import { cityName } from "@/lib/itineraries/public";
import { cn } from "@/lib/utils";

import { Reveal } from "./reveal";

const tile =
  "h-11 rounded-xl border-transparent bg-muted px-4 font-semibold shadow-none dark:bg-muted";

type Group = { cityId: string; fromDay: number; toDay: number };
type HotelResult = Schema<"HotelSearchResultDto">;
type FlightOption = Schema<"FlightOptionDto">;
type FlightPage = { data: FlightOption[]; message?: string | null };

type HotelAnswer = {
  search: {
    cityId: string;
    checkIn: string;
    checkOut: string;
    guests: number;
    rooms: number;
  };
  data: HotelResult[];
};

type FlightAnswer = FlightPage & {
  search: {
    origin: string;
    destinations: string[];
    date: string;
    returnDate?: string;
  };
  returnFlights?: FlightPage | null;
};

/**
 * ITN-25 and ITN-26: find what to book for this trip without leaving it.
 * Hotels for one stretch of days in the same city (check-in its first day,
 * check-out the day after its last), or flights from an airport to the
 * first day's city, out on the start date and, for a round trip, back on
 * the last day. Results lead into the usual booking pages.
 */
export function TripFinder({
  itineraryId,
  groups,
  airports,
}: {
  itineraryId: string;
  groups: Group[];
  airports: { code: string; name: string; city?: string | null }[];
}) {
  const [tab, setTab] = useState<"hotels" | "flights">("hotels");
  const [open, setOpen] = useState(false);

  return (
    <section
      aria-labelledby="finder-title"
      className="grid gap-4 rounded-[20px] border bg-card p-5 text-card-foreground sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2
          id="finder-title"
          className="font-sans text-xl font-bold tracking-normal"
        >
          Book for this trip
        </h2>
        <Button
          variant="outline"
          size="sm"
          aria-expanded={open}
          disabled={!groups.length}
          onClick={() => setOpen((o) => !o)}
        >
          <Search /> {open ? "Hide" : "Find hotels and flights"}
        </Button>
      </div>
      {!groups.length && (
        <p className="text-sm text-muted-foreground">
          Add a day first: hotels and flights follow the trip&apos;s cities and
          dates.
        </p>
      )}

      <Reveal open={open && groups.length > 0}>
        <div className="grid gap-5">
          <div
            role="tablist"
            aria-label="What to find"
            className="inline-flex w-fit gap-1 rounded-xl bg-muted p-1"
          >
            {(
              [
                { v: "hotels", l: "Hotels", Icon: BedDouble },
                { v: "flights", l: "Flights", Icon: Plane },
              ] as const
            ).map(({ v, l, Icon }) => (
              <button
                key={v}
                type="button"
                role="tab"
                aria-selected={tab === v}
                onClick={() => setTab(v)}
                className={cn(
                  "inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg px-4 text-sm font-bold transition-colors duration-150 ease-out focus-visible:ring-4 focus-visible:ring-ring/50 focus-visible:outline-none",
                  tab === v
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon className="size-4" aria-hidden /> {l}
              </button>
            ))}
          </div>
          {tab === "hotels" ? (
            <HotelsForGroup itineraryId={itineraryId} groups={groups} />
          ) : (
            <FlightsToTrip
              itineraryId={itineraryId}
              firstCity={groups[0].cityId}
              airports={airports}
            />
          )}
        </div>
      </Reveal>
    </section>
  );
}

function HotelsForGroup({
  itineraryId,
  groups,
}: {
  itineraryId: string;
  groups: Group[];
}) {
  const [groupIndex, setGroupIndex] = useState(0);
  const [guests, setGuests] = useState("2");
  const [rooms, setRooms] = useState("1");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [answer, setAnswer] = useState<HotelAnswer | null>(null);

  async function search(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await unwrap(
        api.GET("/api/itineraries/{id}/hotels", {
          params: {
            path: { id: itineraryId },
            query: {
              groupIndex,
              guests: Number(guests),
              rooms: Number(rooms),
            },
          },
        }),
      );
      setAnswer(res as unknown as HotelAnswer);
    } catch (err) {
      setAnswer(null);
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  const s = answer?.search;
  const nights = s ? nightsBetween(s.checkIn, s.checkOut) : 0;

  return (
    <div className="grid gap-4">
      <form
        onSubmit={search}
        className="grid grid-cols-2 gap-3 lg:grid-cols-[1.6fr_0.6fr_0.6fr_auto] lg:items-end"
      >
        <FormField
          label="Where and when"
          htmlFor="fh-group"
          className="col-span-2 lg:col-span-1"
        >
          <NativeSelect
            id="fh-group"
            value={groupIndex}
            onChange={(e) => setGroupIndex(Number(e.target.value))}
            className={tile}
          >
            {groups.map((g, i) => (
              <option key={`${g.cityId}-${g.fromDay}`} value={i}>
                {cityName(g.cityId)},{" "}
                {g.fromDay === g.toDay
                  ? `day ${g.fromDay}`
                  : `days ${g.fromDay} to ${g.toDay}`}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField label="Guests" htmlFor="fh-guests">
          <Input
            id="fh-guests"
            type="number"
            min={1}
            max={50}
            value={guests}
            onChange={(e) => setGuests(e.target.value)}
            className={`${tile} tabular-nums`}
          />
        </FormField>
        <FormField label="Rooms" htmlFor="fh-rooms">
          <Input
            id="fh-rooms"
            type="number"
            min={1}
            max={20}
            value={rooms}
            onChange={(e) => setRooms(e.target.value)}
            className={`${tile} tabular-nums`}
          />
        </FormField>
        <Button
          type="submit"
          disabled={loading}
          className="col-span-2 h-11 rounded-xl px-5 font-bold lg:col-span-1"
        >
          {loading ? <Loader2 className="animate-spin" /> : <Search />}
          Find hotels
        </Button>
      </form>

      {error && (
        <Alert variant="destructive">
          <AlertTitle>{error}</AlertTitle>
        </Alert>
      )}

      {answer &&
        s &&
        (answer.data.length ? (
          <div className="grid gap-3">
            <p className="text-sm text-muted-foreground">
              {plural(answer.data.length, "hotel")} in {cityName(s.cityId)} free
              from {s.checkIn} to {s.checkOut} ({plural(nights, "night")}
              ).
            </p>
            {answer.data.map((hotel) => (
              <HotelCard
                key={hotel.id}
                hotel={hotel}
                nights={nights}
                place={cityName(hotel.cityId)}
                href={`/hotels/${hotel.id}?${stayParams(s)}`}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            title={`No hotels free in ${cityName(s.cityId)} for these days`}
            description="Try fewer rooms or guests, or another stretch of the trip."
          />
        ))}
    </div>
  );
}

function FlightsToTrip({
  itineraryId,
  firstCity,
  airports,
}: {
  itineraryId: string;
  firstCity: string;
  airports: { code: string; name: string; city?: string | null }[];
}) {
  const [origin, setOrigin] = useState("");
  const [roundTrip, setRoundTrip] = useState(true);
  const [counts, setCounts] = useState({ adults: 1, children: 0, infants: 0 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [answer, setAnswer] = useState<FlightAnswer | null>(null);
  const seats = counts.adults + counts.children;

  async function search(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await unwrap(
        api.GET("/api/itineraries/{id}/flights", {
          params: {
            path: { id: itineraryId },
            query: {
              origin: origin.trim().toUpperCase(),
              roundTrip,
              ...counts,
            },
          },
        }),
      );
      setAnswer(res as unknown as FlightAnswer);
    } catch (err) {
      setAnswer(null);
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  const s = answer?.search;
  const list = (
    page: FlightPage | null | undefined,
    select: (flight: string, cabin: CabinCategory) => string | null,
  ) =>
    page?.data.length ? (
      <div className="grid gap-3">
        {page.data.map((f) => (
          <FlightCard
            key={f._id}
            flight={f}
            passengers={seats}
            detailsHref={`/flights/${f._id}?${new URLSearchParams({
              adults: String(counts.adults),
              children: String(counts.children),
              infants: String(counts.infants),
            })}`}
            selectHref={(cabin) => select(f._id, cabin)}
          />
        ))}
      </div>
    ) : (
      <EmptyState title={page?.message || "No flights found"} />
    );

  return (
    <div className="grid gap-4">
      <datalist id="trip-airports">
        {airports.map((a) => (
          <option key={a.code} value={a.code}>
            {a.city ? `${a.city}, ` : ""}
            {a.name}
          </option>
        ))}
      </datalist>
      <form
        onSubmit={search}
        className="grid grid-cols-3 gap-3 lg:grid-cols-[1fr_0.6fr_0.6fr_0.6fr_auto_auto] lg:items-end"
      >
        <FormField
          label={`From (to ${cityName(firstCity)})`}
          htmlFor="ff-origin"
          className="col-span-3 lg:col-span-1"
        >
          <Input
            id="ff-origin"
            list="trip-airports"
            maxLength={3}
            value={origin}
            onChange={(e) => setOrigin(e.target.value)}
            placeholder="CAI"
            required
            className={`${tile} font-mono uppercase`}
          />
        </FormField>
        {(
          [
            ["adults", "Adults", 1],
            ["children", "Kids 2–11", 0],
            ["infants", "Infants", 0],
          ] as const
        ).map(([key, label, min]) => (
          <FormField key={key} label={label} htmlFor={`ff-${key}`}>
            <Input
              id={`ff-${key}`}
              type="number"
              min={min}
              max={9}
              value={counts[key]}
              onChange={(e) =>
                setCounts({ ...counts, [key]: Number(e.target.value) })
              }
              className={`${tile} tabular-nums`}
            />
          </FormField>
        ))}
        <label className="col-span-3 flex h-11 items-center gap-2 text-sm font-semibold lg:col-span-1">
          <input
            type="checkbox"
            checked={roundTrip}
            onChange={(e) => setRoundTrip(e.target.checked)}
            className="size-4 accent-primary"
          />
          Round trip
        </label>
        <Button
          type="submit"
          disabled={loading || origin.trim().length !== 3}
          className="col-span-3 h-11 rounded-xl px-5 font-bold lg:col-span-1"
        >
          {loading ? <Loader2 className="animate-spin" /> : <Search />}
          Find flights
        </Button>
      </form>

      {error && (
        <Alert variant="destructive">
          <AlertTitle>{error}</AlertTitle>
        </Alert>
      )}

      {answer && s && (
        <div className="grid gap-5">
          <p className="text-sm text-muted-foreground">
            {s.origin} to {s.destinations.join(" or ")}, out {s.date}
            {s.returnDate ? `, back ${s.returnDate}` : ""}. Local times.
            {s.returnDate &&
              " Pick your flight out here; you choose the flight back next."}
          </p>
          {s.returnDate
            ? // Choosing the flight out opens the regular round-trip search at
              // its second step, with this flight and cabin picked (FLT-12).
              list(answer, (id, cabin) => {
                const f = answer.data.find((x) => x._id === id)!;
                return `/flights?${new URLSearchParams({
                  from: s.origin,
                  to: f.to.code,
                  date: s.date,
                  returnDate: s.returnDate!,
                  adults: String(counts.adults),
                  children: String(counts.children),
                  infants: String(counts.infants),
                  out: id,
                  cabin,
                })}`;
              })
            : list(answer, (id, cabin) => bookHref(counts, id, cabin))}
        </div>
      )}
    </div>
  );
}
