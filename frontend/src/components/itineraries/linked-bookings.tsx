"use client";

import { useState } from "react";
import { BedDouble, Link2, Plane, Plus, Unlink } from "lucide-react";

import { FormField } from "@/components/common/form-field";
import { NativeSelect } from "@/components/common/native-select";
import { Button } from "@/components/ui/button";
import { api, unwrap } from "@/lib/api/client";
import { formatAmount } from "@/lib/money";

import { Reveal } from "./reveal";
import { useMutate } from "./use-mutate";

const tile =
  "h-10 rounded-xl border-transparent bg-muted px-3 font-semibold shadow-none dark:bg-muted";

export type BookingLink = {
  _id: string;
  type: "flight" | "hotel";
  bookingId: string;
  dayNumber: number;
  reference: string | null;
  label: string;
  amount: number;
  currency: string;
};

export type Linkable = { type: "flight" | "hotel"; id: string; label: string };

/**
 * ITN-27: my paid bookings tied to days of this trip. Each one counts in
 * the budget on its day (hotels as Stay, flights as Between cities). Linked
 * bookings stay private: they are not on the shared page or in copies.
 */
export function LinkedBookings({
  itineraryId,
  links,
  linkable,
  days,
}: {
  itineraryId: string;
  links: BookingLink[];
  linkable: Linkable[];
  days: { _id: string; number: number }[];
}) {
  const { run, pending } = useMutate();
  const [open, setOpen] = useState(false);
  const free = linkable.filter((b) => !links.some((l) => l.bookingId === b.id));
  const [pick, setPick] = useState("");
  const [dayId, setDayId] = useState(days[0]?._id ?? "");
  const chosen = free.find((b) => `${b.type}:${b.id}` === pick) ?? free[0];

  return (
    <section
      aria-labelledby="links-title"
      className="rounded-[20px] border bg-card p-5 text-card-foreground"
    >
      <div className="flex items-center justify-between gap-3">
        <h2
          id="links-title"
          className="font-sans text-lg font-bold tracking-normal"
        >
          Your bookings
        </h2>
        <Button
          variant="outline"
          size="sm"
          aria-expanded={open}
          disabled={!free.length || !days.length}
          onClick={() => setOpen((o) => !o)}
        >
          <Plus /> Link
        </Button>
      </div>

      {links.length ? (
        <ul className="mt-3 divide-y divide-dashed text-sm">
          {links.map((l) => {
            const Icon = l.type === "flight" ? Plane : BedDouble;
            return (
              <li key={l._id} className="flex items-center gap-3 py-2.5">
                <Icon className="size-4 shrink-0 text-primary" aria-hidden />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">
                    {l.label}
                  </span>
                  <span className="font-mono text-xs text-muted-foreground">
                    {l.reference ?? "No reference"} · day {l.dayNumber}
                  </span>
                </span>
                <span className="font-mono tabular-nums">
                  {formatAmount(l.amount, l.currency)}
                </span>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-8"
                  aria-label={`Unlink ${l.label}`}
                  disabled={pending}
                  onClick={() =>
                    run(() =>
                      unwrap(
                        api.DELETE("/api/itineraries/{id}/bookings/{linkId}", {
                          params: { path: { id: itineraryId, linkId: l._id } },
                        }),
                      ),
                    )
                  }
                >
                  <Unlink />
                </Button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-muted-foreground">
          {linkable.length
            ? "Link a paid flight or stay to a day and it counts in the budget."
            : "Book a flight or a hotel, then link it here."}
        </p>
      )}

      <Reveal open={open && !!chosen}>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!chosen) return;
            const ok = await run(
              () =>
                unwrap(
                  api.POST("/api/itineraries/{id}/bookings", {
                    params: { path: { id: itineraryId } },
                    body: { type: chosen.type, bookingId: chosen.id, dayId },
                  }),
                ),
              "Booking linked; the budget now counts it",
            );
            if (ok) {
              setOpen(false);
              setPick("");
            }
          }}
          className="mt-4 grid gap-3"
        >
          <FormField label="Booking" htmlFor="lb-booking">
            <NativeSelect
              id="lb-booking"
              value={chosen ? `${chosen.type}:${chosen.id}` : ""}
              onChange={(e) => setPick(e.target.value)}
              className={tile}
            >
              {free.map((b) => (
                <option key={b.id} value={`${b.type}:${b.id}`}>
                  {b.label}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <FormField label="On" htmlFor="lb-day">
            <NativeSelect
              id="lb-day"
              value={dayId}
              onChange={(e) => setDayId(e.target.value)}
              className={tile}
            >
              {days.map((d) => (
                <option key={d._id} value={d._id}>
                  Day {d.number}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <div className="flex gap-2">
            <Button type="submit" size="sm" disabled={pending || !dayId}>
              <Link2 /> Link booking
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
          </div>
        </form>
      </Reveal>
    </section>
  );
}
