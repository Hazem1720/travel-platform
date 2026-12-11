"use client";

import { useState } from "react";

import { cn } from "@/lib/utils";

export type StripNight = {
  date: string;
  /** "Mon" and "12", shown above the cell. */
  weekday: string;
  day: string;
  label: string;
  cell: string;
  reference: string | null;
};

/**
 * One room's nights (HTL-06). F16: each night is a button, so phone and
 * keyboard users can read its date, status and reservation too: tapping or
 * focusing a night writes its details in the line under the strip.
 */
export function NightStrip({
  roomName,
  nights,
  from,
}: {
  roomName: string;
  nights: StripNight[];
  from: string;
}) {
  const [picked, setPicked] = useState<StripNight | null>(null);

  return (
    <div className="grid gap-2">
      {/* The nights: the only part that scrolls sideways on a phone.
          relative: keeps anything absolutely positioned inside the scroller,
          so it never widens the page on phones (GEN-15). */}
      <div className="relative -mx-1 overflow-x-auto px-1 pt-1 pb-1">
        <ol
          className="grid w-max grid-flow-col gap-1"
          aria-label={`Room ${roomName}, ${nights.length} nights from ${from}`}
        >
          {nights.map((n) => {
            const on = picked?.date === n.date;
            return (
              <li key={n.date} className="grid justify-items-center gap-1">
                <span
                  aria-hidden
                  className="font-mono text-[11px] font-semibold text-muted-foreground tabular-nums"
                >
                  {n.weekday}
                  <br />
                  {n.day}
                </span>
                <button
                  type="button"
                  aria-label={`${n.date}: ${n.label}${n.reference ? `, reservation ${n.reference}` : ""}`}
                  aria-pressed={on}
                  // Focus already picks it (a tap focuses first), so a click
                  // must not toggle it off again.
                  onClick={() => setPicked(n)}
                  onFocus={() => setPicked(n)}
                  className={cn(
                    "block h-9 w-7 cursor-pointer rounded-md outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60",
                    n.cell,
                    on &&
                      "ring-2 ring-foreground ring-offset-2 ring-offset-card",
                  )}
                />
              </li>
            );
          })}
        </ol>
      </div>
      <p
        aria-live="polite"
        className="min-h-5 font-mono text-xs text-muted-foreground tabular-nums"
      >
        {picked ? (
          <>
            <span className="font-semibold text-foreground">
              {longDate(picked.date)}
            </span>
            {" · "}
            {picked.label}
            {picked.reference && ` · reservation ${picked.reference}`}
          </>
        ) : (
          "Tap a night for its date and reservation."
        )}
      </p>
    </div>
  );
}

/** "Fri 11 Dec 2026": the night's own calendar date, whatever the timezone. */
function longDate(date: string): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}
