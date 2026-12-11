"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useReducedMotion } from "motion/react";
import { ArrowLeftRight, Clock, Plane, Search, Ticket } from "lucide-react";

import { routeBars } from "@/lib/barcode";
import { DESTINATIONS, destination, localClock } from "@/lib/destinations";
import { CABINS } from "@/lib/flights/search";
import { cn } from "@/lib/utils";

const label =
  "font-mono text-[11px] font-semibold tracking-[0.12em] uppercase text-muted-foreground";

function isoDate(d: Date) {
  return d.toISOString().slice(0, 10);
}

/**
 * The dashed arc between the codes, with the plane flying along it. The arc
 * is drawn in a 100-wide box stretched to the gap, but an offset-path is in
 * pixels and is not stretched, so the plane's path is rebuilt from the gap's
 * measured width: with a fixed 100px path it landed a third of the way across
 * and jumped back (GEN-17). The plane fades in at take-off and out at landing
 * (`fly`), so the loop never shows the jump home. Until the width is known
 * the plane is hidden; under reduced motion it waits at the top of the arc.
 */
function FlightArc() {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) =>
      setWidth(Math.round(entry.contentRect.width)),
    );
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={box} aria-hidden className="absolute inset-0">
      <svg
        viewBox="0 0 100 70"
        preserveAspectRatio="none"
        className="size-full overflow-visible"
      >
        <path
          d="M0 60 Q50 -10 100 60"
          fill="none"
          stroke="var(--primary)"
          strokeWidth="2"
          strokeDasharray="2 7"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      {width > 0 && (
        <Plane
          className="absolute top-0 left-0 size-6 animate-fly fill-current text-primary [offset-rotate:auto_45deg] motion-reduce:animate-none motion-reduce:[offset-distance:50%]"
          style={{
            offsetPath: `path('M 0 60 Q ${width / 2} -10 ${width} 60')`,
          }}
        />
      )}
    </div>
  );
}

/** Airport code letters that drop into place when the code changes. */
function Code({ code }: { code: string }) {
  return (
    <span className="inline-flex overflow-hidden font-heading text-code leading-[0.95] font-bold tracking-[-0.02em]">
      {[...code].map((ch, i) => (
        <span
          key={`${code}-${i}`}
          className="inline-block animate-flip-in motion-reduce:animate-none"
          style={{ animationDelay: `${i * 60}ms` }}
        >
          {ch}
        </span>
      ))}
    </span>
  );
}

/**
 * The homepage search, drawn as a boarding pass: it prints out of a slot,
 * tilts toward the pointer, and its stub tears off when you search. A plain
 * GET form to /flights underneath, so it works without JavaScript.
 */
// The date fields open the browser's calendar on click (and on Space), so
// the small native calendar icon can go: it made each date wider than its
// column, and at four columns it sat on top of "1 adult". Typing still works.
const dateInput =
  "w-full min-w-0 cursor-pointer bg-transparent text-lg font-bold outline-none [&::-webkit-calendar-picker-indicator]:hidden";

function openPicker(e: React.MouseEvent<HTMLInputElement>) {
  try {
    e.currentTarget.showPicker();
  } catch {
    // Not supported, or not allowed right now: the field still takes typing.
  }
}

function openPickerOnSpace(e: React.KeyboardEvent<HTMLInputElement>) {
  if (e.key !== " ") return;
  e.preventDefault();
  try {
    e.currentTarget.showPicker();
  } catch {
    // As above.
  }
}

export function BoardingPassSearch() {
  const router = useRouter();
  const reduce = useReducedMotion();
  const [from, setFrom] = useState("CAI");
  const [to, setTo] = useState("CDG");
  const [oneWay, setOneWay] = useState(false);
  const [today, setToday] = useState("");
  const [date, setDate] = useState("");
  const [returnDate, setReturnDate] = useState("");
  const [now, setNow] = useState<Date | null>(null);
  const [swapped, setSwapped] = useState(false);
  const pass = useRef<HTMLFormElement>(null);
  const stub = useRef<HTMLDivElement>(null);
  const main = useRef<HTMLDivElement>(null);

  // Dates and clocks depend on the visitor's "now": read it after hydration.
  useEffect(() => {
    const start = window.setTimeout(() => {
      const d = new Date();
      setToday(isoDate(d));
      setDate(isoDate(new Date(d.getTime() + 14 * 86_400_000)));
      setReturnDate(isoDate(new Date(d.getTime() + 18 * 86_400_000)));
      setNow(d);
    }, 0);
    const id = window.setInterval(() => setNow(new Date()), 30_000);
    return () => {
      window.clearTimeout(start);
      window.clearInterval(id);
    };
  }, []);

  // The pass prints out of the slot once, on arrival.
  useEffect(() => {
    if (reduce || !pass.current) return;
    pass.current.animate(
      [
        { clipPath: "inset(0 0 100% 0)", transform: "translateY(-50px)" },
        { clipPath: "inset(0 0 0 0)", transform: "none" },
      ],
      {
        duration: 1400,
        delay: 350,
        easing: "cubic-bezier(0.65,0,0.35,1)",
        fill: "backwards",
      },
    );
  }, [reduce]);

  // A gentle tilt toward the pointer on desktop.
  useEffect(() => {
    const el = pass.current;
    if (reduce || !el || !window.matchMedia("(pointer: fine)").matches) return;
    const wrap = el.parentElement!;
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      el.style.transform = `rotateY(${x * 4}deg) rotateX(${-y * 4}deg)`;
    };
    const onLeave = () => (el.style.transform = "");
    wrap.addEventListener("pointermove", onMove);
    wrap.addEventListener("pointerleave", onLeave);
    return () => {
      wrap.removeEventListener("pointermove", onMove);
      wrap.removeEventListener("pointerleave", onLeave);
    };
  }, [reduce]);

  const same = from === to;
  const a = destination(from);
  const b = destination(to);
  const barcode = useMemo(() => routeBars(from + to), [from, to]);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (same) return;
    const params = new URLSearchParams();
    new FormData(e.currentTarget).forEach((value, key) => {
      if (typeof value === "string" && value !== "") params.set(key, value);
    });
    const href = `/flights?${params}`;
    if (reduce || window.innerWidth < 1024 || !stub.current || !main.current) {
      router.push(href);
      return;
    }
    // Tear the stub off along the perforation, then slide the pass away.
    router.prefetch(href);
    if (pass.current) pass.current.style.transform = "";
    await stub.current.animate(
      [
        { transform: "none" },
        { transform: "rotate(-3deg) translate(4px,-4px)", offset: 0.25 },
        { transform: "translate(120px, 520px) rotate(28deg)", opacity: 0 },
      ],
      { duration: 800, easing: "cubic-bezier(0.55,0,0.6,1)", fill: "forwards" },
    ).finished;
    main.current.animate(
      [
        { transform: "none", opacity: 1 },
        { transform: "translateX(-60px)", opacity: 0 },
      ],
      { duration: 300, easing: "cubic-bezier(0.7,0,0.84,0)", fill: "forwards" },
    );
    window.setTimeout(() => router.push(href), 250);
  }

  return (
    <div className="[perspective:1600px]">
      <div
        aria-hidden
        className="relative z-0 -mx-3 -mb-2 h-3.5 rounded-full bg-slot shadow-[inset_0_4px_6px_color-mix(in_oklch,var(--stub-ink),transparent_30%)]"
      />
      <form
        ref={pass}
        action="/flights"
        method="get"
        onSubmit={onSubmit}
        className="relative z-10 grid drop-shadow-[0_30px_40px_color-mix(in_oklch,var(--chrome-deep),transparent_45%)] transition-transform duration-500 [transform-style:preserve-3d] lg:grid-cols-[minmax(0,1fr)_300px]"
      >
        <div
          ref={main}
          className="relative overflow-hidden rounded-t-[22px] bg-card px-5 pt-6 pb-6 text-card-foreground sm:px-8 lg:rounded-l-[22px] lg:rounded-tr-none lg:ticket-notch lg:[--notch-x:100%]"
        >
          <div
            aria-hidden
            className="absolute inset-x-0 top-0 h-2.5 livery-band"
          />
          <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4">
            <span className={cn(label, "flex items-center gap-2 text-primary")}>
              <Ticket className="size-4" aria-hidden /> Flight search
            </span>
            <fieldset className="inline-flex gap-0.5 rounded-lg bg-muted p-1">
              <legend className="sr-only">Trip type</legend>
              {[
                { v: false, l: "Round trip" },
                { v: true, l: "One way" },
              ].map((o) => (
                <label key={o.l} className="relative cursor-pointer">
                  <input
                    type="radio"
                    name="trip"
                    form="none"
                    checked={oneWay === o.v}
                    onChange={() => setOneWay(o.v)}
                    className="peer absolute inset-0 cursor-pointer opacity-0"
                  />
                  <span className="block rounded-md px-3 py-1.5 text-[13px] font-semibold text-muted-foreground transition-colors peer-checked:bg-primary peer-checked:text-primary-foreground peer-focus-visible:ring-2 peer-focus-visible:ring-ring">
                    {o.l}
                  </span>
                </label>
              ))}
            </fieldset>
          </div>

          <div className="grid grid-cols-[minmax(0,1fr)_minmax(56px,1fr)_minmax(0,1fr)] items-center gap-3 py-5">
            <label className="relative -m-2 grid cursor-pointer rounded-2xl p-2 transition-colors focus-within:bg-secondary hover:bg-muted">
              <span className={label}>From</span>
              <Code code={from} />
              <span className="font-semibold text-muted-foreground">
                {a?.city ?? from}
              </span>
              <select
                name="from"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                aria-label="From"
                className="absolute inset-0 cursor-pointer opacity-0"
              >
                {DESTINATIONS.map((d) => (
                  <option key={d.code} value={d.code}>
                    {d.city} ({d.code})
                  </option>
                ))}
              </select>
            </label>

            <div className="relative h-[70px]" aria-hidden={false}>
              <FlightArc />
              <button
                type="button"
                onClick={() => {
                  setFrom(to);
                  setTo(from);
                  setSwapped((s) => !s);
                }}
                aria-label="Swap origin and destination"
                className={cn(
                  "absolute -bottom-3 left-1/2 grid size-9 -translate-x-1/2 cursor-pointer place-items-center rounded-full border bg-card text-primary transition-[rotate,border-color] duration-500 hover:border-primary",
                  swapped && "rotate-180",
                )}
              >
                <ArrowLeftRight className="size-4" />
              </button>
            </div>

            <label className="relative -m-2 grid cursor-pointer justify-items-end rounded-2xl p-2 text-right transition-colors focus-within:bg-secondary hover:bg-muted">
              <span className={label}>To</span>
              <Code code={to} />
              <span className="font-semibold text-muted-foreground">
                {b?.city ?? to}
              </span>
              <select
                name="to"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                aria-label="To"
                className="absolute inset-0 cursor-pointer opacity-0"
              >
                {DESTINATIONS.map((d) => (
                  <option key={d.code} value={d.code}>
                    {d.city} ({d.code})
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-2 border-t border-dashed md:grid-cols-4">
            {[
              {
                l: "Depart",
                el: (
                  <input
                    type="date"
                    name="date"
                    required
                    min={today || undefined}
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    onClick={openPicker}
                    onKeyDown={openPickerOnSpace}
                    className={dateInput}
                  />
                ),
              },
              {
                l: "Return",
                off: oneWay,
                el: (
                  <input
                    type="date"
                    name="returnDate"
                    disabled={oneWay}
                    min={date || today || undefined}
                    value={oneWay ? "" : returnDate}
                    onChange={(e) => setReturnDate(e.target.value)}
                    onClick={openPicker}
                    onKeyDown={openPickerOnSpace}
                    className={dateInput}
                  />
                ),
              },
              {
                l: "Passengers",
                el: (
                  <select
                    name="adults"
                    defaultValue="1"
                    aria-label="Passengers"
                    className="w-full cursor-pointer appearance-none bg-transparent text-lg font-bold outline-none"
                  >
                    {[1, 2, 3, 4, 5, 6].map((n) => (
                      <option key={n} value={n}>
                        {n} adult{n > 1 ? "s" : ""}
                      </option>
                    ))}
                  </select>
                ),
              },
              {
                l: "Class",
                el: (
                  <select
                    name="cabin"
                    defaultValue=""
                    aria-label="Class"
                    className="w-full cursor-pointer appearance-none bg-transparent text-lg font-bold outline-none"
                  >
                    <option value="">Any class</option>
                    {CABINS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                ),
              },
            ].map((c, i) => (
              <label
                key={c.l}
                className={cn(
                  "grid gap-1 px-3 pt-4 pb-1 focus-within:text-primary",
                  i % 2 ? "border-l" : "",
                  i === 2 && "max-md:border-t md:border-l",
                  i === 3 && "max-md:border-t",
                  i === 0 && "pl-0",
                  i === 2 && "max-md:pl-0",
                  c.off && "pointer-events-none opacity-35",
                )}
              >
                <span className={label}>{c.l}</span>
                {c.el}
              </label>
            ))}
          </div>
        </div>

        <div
          ref={stub}
          className="relative grid content-between gap-4 rounded-b-[22px] bg-accent px-6 py-5 text-accent-foreground before:absolute before:inset-x-6 before:top-0 before:border-t-[2.5px] before:border-dashed before:border-current/30 lg:gap-5 lg:rounded-l-none lg:rounded-r-[22px] lg:py-6 lg:ticket-notch lg:[--notch-x:0] lg:before:inset-x-auto lg:before:inset-y-6 lg:before:left-0 lg:before:border-t-0 lg:before:border-l-[2.5px]"
        >
          <div className="grid gap-4">
            <div className="max-lg:hidden">
              <span className={cn(label, "text-current/70")}>Route</span>
              <p className="font-heading text-[28px] leading-none font-bold">
                {from}–{to}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <span className={cn(label, "text-current/70")}>Local now</span>
                <p className="mt-1 font-mono text-base font-bold tabular-nums">
                  {now && a ? localClock(a.timeZone, now) : "--:--"}
                </p>
              </div>
              <div>
                <span className={cn(label, "text-current/70")}>There</span>
                <p className="mt-1 font-mono text-base font-bold tabular-nums">
                  {now && b ? localClock(b.timeZone, now) : "--:--"}
                </p>
              </div>
            </div>
          </div>
          <p
            role="status"
            className={cn(
              "flex items-start gap-2 text-sm font-semibold",
              // On phones only the error shows, so Search stays above the fold.
              !same && "max-lg:hidden",
              same
                ? "font-bold underline decoration-2 underline-offset-4"
                : "opacity-80",
            )}
          >
            <Clock className="mt-0.5 size-4 shrink-0" aria-hidden />
            {same
              ? "Pick a destination different from where you fly from."
              : "Times are local to each airport."}
          </p>
          <div
            aria-hidden
            className="hidden h-14 items-stretch gap-0.5 lg:flex"
          >
            {barcode.map((w, i) => (
              <i
                key={`${from}${to}-${i}`}
                className="block origin-bottom animate-bar-grow rounded-[1px] bg-current motion-reduce:animate-none"
                style={{ width: w, animationDelay: `${i * 12}ms` }}
              />
            ))}
          </div>
          <button
            type="submit"
            disabled={same}
            className="inline-flex h-14 w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-stub-ink text-base font-bold text-chrome-foreground transition-[transform,opacity] hover:-translate-y-0.5 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Search className="size-5" /> Search flights
          </button>
        </div>
      </form>
    </div>
  );
}
