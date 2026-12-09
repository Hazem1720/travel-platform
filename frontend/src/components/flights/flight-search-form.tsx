import { Plane, Search } from "lucide-react";

import type { Schema } from "@/lib/api/types";
import { routeBars } from "@/lib/barcode";
import { destination, localClock } from "@/lib/destinations";
import { CABINS, type FlightSearch } from "@/lib/flights/search";

import { SwapAirports } from "./swap-airports";

// The form is printed like the homepage boarding pass: big codes on the
// paper, then ruled cells with small mono labels.
const label =
  "font-mono text-[11px] font-semibold tracking-[0.12em] uppercase text-muted-foreground";
const code =
  "w-full min-w-0 bg-transparent font-heading text-[clamp(1.6rem,6.6vw,3.6rem)] leading-none font-extrabold tracking-[-0.02em] uppercase outline-none placeholder:text-muted-foreground/40";
const cell =
  "grid content-start gap-1 px-3 pt-4 pb-1 focus-within:text-primary first:pl-0";
const value =
  "w-full cursor-pointer bg-transparent text-lg font-bold text-foreground outline-none";

type Airport = Schema<"AirportDto">;

/**
 * FLT-11 / FLT-12 / FLT-15. A plain GET form: submitting it changes the URL
 * (/flights?from=...&to=...), and the page renders the results on the
 * server. Works without JavaScript, and every search is a shareable link.
 * Leave "Return date" empty for a one-way trip.
 */
export function FlightSearchForm({
  search,
  airports,
  today,
}: {
  search: FlightSearch;
  airports: Airport[];
  today: string;
}) {
  // Rendered on the server at request time: the clocks show the local time
  // at each airport when the page was served.
  const origin = destination(search.from);
  const dest = destination(search.to);
  return (
    <form
      action="/flights"
      method="get"
      className="grid drop-shadow-[0_24px_30px_color-mix(in_oklch,var(--foreground),transparent_82%)] lg:grid-cols-[minmax(0,1fr)_240px]"
    >
      <div className="relative grid gap-5 overflow-hidden rounded-t-[22px] bg-card p-6 pt-8 text-card-foreground lg:rounded-l-[22px] lg:rounded-tr-none lg:ticket-notch lg:[--notch-x:100%]">
        <div aria-hidden className="absolute inset-x-0 top-0 h-2 livery-band" />
        <datalist id="airports">
          {airports.map((a) => (
            <option key={a.code} value={a.code}>
              {a.city ? `${a.city}, ` : ""}
              {a.name}
            </option>
          ))}
        </datalist>

        {/* From and To printed on the paper, like the homepage pass. */}
        <div className="grid grid-cols-[minmax(0,1fr)_44px_minmax(0,1fr)] items-center gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(56px,1fr)_minmax(0,1fr)]">
          <label className="-m-2 grid rounded-2xl p-2 transition-colors focus-within:bg-secondary hover:bg-muted">
            <span className={label}>From</span>
            <input
              id="from"
              name="from"
              list="airports"
              defaultValue={search.from}
              placeholder="CAI"
              autoComplete="off"
              maxLength={3}
              required
              className={code}
            />
            <span className="font-semibold text-muted-foreground">
              {origin?.city ?? "Airport code"}
            </span>
          </label>
          <div className="relative h-[64px]">
            <svg
              aria-hidden
              viewBox="0 0 100 64"
              preserveAspectRatio="none"
              className="size-full overflow-visible"
            >
              <path
                d="M0 56 Q50 -8 100 56"
                fill="none"
                stroke="var(--primary)"
                strokeWidth="2"
                strokeDasharray="2 7"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
            <Plane
              aria-hidden
              className="absolute top-0 left-1/2 size-5 -translate-x-1/2 rotate-45 fill-current text-primary"
            />
            <span className="absolute -bottom-3 left-1/2 -translate-x-1/2">
              <SwapAirports />
            </span>
          </div>
          <label className="-m-2 grid justify-items-end rounded-2xl p-2 text-right transition-colors focus-within:bg-secondary hover:bg-muted">
            <span className={label}>To</span>
            <input
              id="to"
              name="to"
              list="airports"
              defaultValue={search.to}
              placeholder="DXB"
              autoComplete="off"
              maxLength={3}
              required
              // Right-to-left anchors the code to the column's right edge, in
              // line with the "To" label and the city.
              dir="rtl"
              className={`${code} text-right`}
            />
            <span className="font-semibold text-muted-foreground">
              {dest?.city ?? "Airport code"}
            </span>
          </label>
        </div>

        {/* The other fields as the pass's ruled, labelled cells. */}
        <div className="grid grid-cols-2 border-t border-dashed md:grid-cols-[1fr_1fr_0.9fr_1.5fr]">
          <label className={cell}>
            <span className={label}>Depart</span>
            <input
              id="date"
              name="date"
              type="date"
              min={today}
              defaultValue={search.date}
              required
              className={value}
            />
          </label>
          <label className={`${cell} border-l`}>
            <span className={label}>Return · optional</span>
            <input
              id="returnDate"
              name="returnDate"
              type="date"
              min={search.date || today}
              defaultValue={search.returnDate}
              className={value}
            />
          </label>
          <label className={`${cell} max-md:border-t max-md:pl-0 md:border-l`}>
            <span className={label}>Class</span>
            <select
              id="cabin"
              name="cabin"
              defaultValue={search.cabin}
              className={`${value} appearance-none [&>option]:bg-background`}
            >
              <option value="">Any class</option>
              {CABINS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
          <div
            className={`${cell} col-span-2 grid-cols-3 gap-x-4 max-md:border-t max-md:pl-0 md:col-span-1 md:border-l`}
          >
            {[
              {
                id: "adults",
                l: "Adults",
                age: "12+",
                min: 1,
                v: search.adults,
              },
              {
                id: "children",
                l: "Kids",
                age: "2–11",
                min: 0,
                v: search.children,
              },
              {
                id: "infants",
                l: "Infants",
                age: "under 2",
                min: 0,
                v: search.infants,
              },
            ].map((f) => (
              <label key={f.id} className="grid gap-1">
                <span
                  className={`${label} tracking-[0.06em] whitespace-nowrap`}
                >
                  {f.l}
                </span>
                <input
                  id={f.id}
                  name={f.id}
                  type="number"
                  min={f.min}
                  max={9}
                  defaultValue={f.v}
                  className={`${value} tabular-nums`}
                />
                <span className="text-xs font-medium text-muted-foreground">
                  {f.age}
                </span>
              </label>
            ))}
          </div>
        </div>

        {/* A new search starts again from page 1 with the same sort and
              price filter. */}
        <input type="hidden" name="sort" value={search.sort} />
        {search.minPrice && (
          <input type="hidden" name="minPrice" value={search.minPrice} />
        )}
        {search.maxPrice && (
          <input type="hidden" name="maxPrice" value={search.maxPrice} />
        )}
      </div>
      <div className="relative grid content-between gap-6 rounded-b-[22px] bg-accent p-6 text-accent-foreground before:absolute before:inset-x-6 before:top-0 before:border-t-[2.5px] before:border-dashed before:border-current/30 lg:rounded-l-none lg:rounded-r-[22px] lg:ticket-notch lg:[--notch-x:0] lg:before:inset-x-auto lg:before:inset-y-6 lg:before:left-0 lg:before:border-t-0 lg:before:border-l-[2.5px]">
        <div className="grid grid-cols-2 gap-3">
          {[
            { label: "Local now", place: origin },
            { label: "There", place: dest },
          ].map((c) => (
            <div key={c.label}>
              <p className="font-mono text-[11px] font-semibold tracking-[0.12em] uppercase opacity-70">
                {c.label}
              </p>
              <p className="mt-1 font-mono text-lg font-bold tabular-nums">
                {c.place ? localClock(c.place.timeZone) : "--:--"}
              </p>
              <p className="text-xs font-semibold opacity-75">
                {c.place?.city ?? "Any airport"}
              </p>
            </div>
          ))}
        </div>
        <div aria-hidden className="hidden h-12 items-stretch gap-0.5 lg:flex">
          {routeBars(`${search.from}${search.to}`, 40).map((w, i) => (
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
          <Search className="size-5" /> Search flights
        </button>
      </div>
    </form>
  );
}
