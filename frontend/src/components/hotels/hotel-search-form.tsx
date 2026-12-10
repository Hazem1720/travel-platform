import { BedDouble, Search } from "lucide-react";

import { routeBars } from "@/lib/barcode";
import {
  nightsBetween,
  plural,
  stayDate,
  type HotelSearch,
} from "@/lib/hotels/search";
import type { Country } from "@/lib/hotels/places";

import { PlaceSelect } from "./place-select";

const label =
  "font-mono text-[11px] font-semibold tracking-[0.12em] uppercase text-muted-foreground";
const cell =
  "grid content-start gap-1 px-3 pt-4 pb-1 focus-within:text-primary first:pl-0";
const value =
  "w-full cursor-pointer bg-transparent text-lg font-bold text-foreground outline-none";

/**
 * HTL-11. A plain GET form, printed like the flight pass: the place in big
 * type, then ruled cells for the stay. Submitting changes the URL
 * (/hotels?where=cairo&checkIn=...) and the page renders the results on the
 * server, so it works without JavaScript and every search is a link.
 */
export function HotelSearchForm({
  search,
  countries,
  today,
}: {
  search: HotelSearch;
  countries: Country[];
  today: string;
}) {
  const nights = nightsBetween(search.checkIn, search.checkOut);
  return (
    <form
      action="/hotels"
      method="get"
      className="grid drop-shadow-[0_24px_30px_color-mix(in_oklch,var(--shadow-ink),transparent_82%)] lg:grid-cols-[minmax(0,1fr)_240px]"
    >
      <div className="relative grid gap-5 overflow-hidden rounded-t-[22px] bg-card p-6 pt-8 text-card-foreground lg:rounded-l-[22px] lg:rounded-tr-none lg:ticket-notch lg:[--notch-x:100%]">
        <div aria-hidden className="absolute inset-x-0 top-0 h-2 livery-band" />

        <label className="-m-2 grid rounded-2xl p-2 transition-colors focus-within:bg-secondary hover:bg-muted">
          <span className={label}>Staying in</span>
          <PlaceSelect countries={countries} defaultValue={search.where} />
          <span className="font-semibold text-muted-foreground">
            A city, or anywhere in a country
          </span>
        </label>

        <div className="grid grid-cols-2 border-t border-dashed md:grid-cols-[1fr_1fr_0.7fr_0.7fr]">
          <label className={cell}>
            <span className={label}>Check-in</span>
            <input
              id="checkIn"
              name="checkIn"
              type="date"
              min={today}
              defaultValue={search.checkIn}
              required
              className={value}
            />
          </label>
          <label className={`${cell} border-l`}>
            <span className={label}>Check-out</span>
            <input
              id="checkOut"
              name="checkOut"
              type="date"
              min={search.checkIn || today}
              defaultValue={search.checkOut}
              required
              className={value}
            />
          </label>
          <label className={`${cell} max-md:border-t max-md:pl-0 md:border-l`}>
            <span className={label}>Guests</span>
            <input
              id="guests"
              name="guests"
              type="number"
              min={1}
              max={50}
              defaultValue={search.guests}
              required
              className={`${value} tabular-nums`}
            />
          </label>
          <label className={`${cell} border-l max-md:border-t`}>
            <span className={label}>Rooms</span>
            <input
              id="rooms"
              name="rooms"
              type="number"
              min={1}
              max={20}
              defaultValue={search.rooms}
              required
              className={`${value} tabular-nums`}
            />
          </label>
        </div>

        {/* A new search starts again from page 1 with the same filters. */}
        <input type="hidden" name="sort" value={search.sort} />
        {search.minPrice && (
          <input type="hidden" name="minPrice" value={search.minPrice} />
        )}
        {search.maxPrice && (
          <input type="hidden" name="maxPrice" value={search.maxPrice} />
        )}
        {search.minRating && (
          <input type="hidden" name="minRating" value={search.minRating} />
        )}
      </div>

      <div className="relative grid content-between gap-6 rounded-b-[22px] bg-accent p-6 text-accent-foreground before:absolute before:inset-x-6 before:top-0 before:border-t-[2.5px] before:border-dashed before:border-current/30 lg:rounded-l-none lg:rounded-r-[22px] lg:ticket-notch lg:[--notch-x:0] lg:before:inset-x-auto lg:before:inset-y-6 lg:before:left-0 lg:before:border-t-0 lg:before:border-l-[2.5px]">
        <div>
          <p className="font-mono text-[11px] font-semibold tracking-[0.12em] uppercase opacity-70">
            Your stay
          </p>
          <p className="mt-1 flex items-center gap-2 font-heading text-2xl font-extrabold">
            <BedDouble className="size-6" aria-hidden />
            {nights ? plural(nights, "night") : "-- nights"}
          </p>
          <p className="text-sm font-semibold opacity-75">
            {nights
              ? `${stayDate(search.checkIn)} to ${stayDate(search.checkOut)}`
              : "Pick your dates"}
          </p>
        </div>
        <div aria-hidden className="hidden h-12 items-stretch gap-0.5 lg:flex">
          {routeBars(`${search.where}${search.checkIn}`, 40).map((w, i) => (
            <i
              key={i}
              className="block rounded-[1px] bg-current"
              style={{ width: w }}
            />
          ))}
        </div>
        <button
          type="submit"
          className="inline-flex h-13 w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-stub-ink text-base font-bold text-chrome-foreground transition-transform hover:-translate-y-0.5 active:scale-[0.98]"
        >
          <Search className="size-5" /> Search hotels
        </button>
      </div>
    </form>
  );
}
