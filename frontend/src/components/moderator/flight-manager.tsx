"use client";

import { useState } from "react";
import { Ban, Pencil, Plus, Users } from "lucide-react";

import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { FormField } from "@/components/common/form-field";
import { NativeSelect } from "@/components/common/native-select";
import { Reveal } from "@/components/itineraries/reveal";
import { useMutate } from "@/components/itineraries/use-mutate";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api, unwrap } from "@/lib/api/client";
import type { Schema } from "@/lib/api/types";
import {
  dayShift,
  duration,
  localDate,
  localTime,
  money,
} from "@/lib/flights/format";
import { CABINS, type CabinCategory } from "@/lib/flights/search";
import { cn } from "@/lib/utils";
import { FIELD_TILE_COMPACT } from "@/lib/field-styles";
import { PLATFORM_CURRENCY_SYMBOL } from "@/lib/money";

type Flight = Schema<"FlightDto">;
type Cabin = Schema<"CabinDto">;

const cents = (dollars: string) => Math.round(Number(dollars) * 100);
/** "2026-12-01T14:30" for a datetime-local input. */
const localInput = (local: string) => local.slice(0, 16);

/** The airport suggestions every flight form shares. */
export function AirportOptions({
  airports,
}: {
  airports: { code: string; name: string; city?: string | null }[];
}) {
  return (
    <datalist id="airport-codes">
      {airports.map((a) => (
        <option key={a.code} value={a.code}>
          {a.city ? `${a.city}, ` : ""}
          {a.name}
        </option>
      ))}
    </datalist>
  );
}

/**
 * FLT-03: a new flight, times in each airport's own local time. The
 * backend refuses the same airport twice, an arrival not after departure, a
 * past departure and a duplicate flight number on the same day.
 */
export function NewFlightForm() {
  const { run, pending } = useMutate();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({
    flightNumber: "",
    from: "",
    to: "",
    departureLocal: "",
    arrivalLocal: "",
  });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const ok = await run(
      () =>
        unwrap(
          api.POST("/api/flights", {
            body: {
              ...f,
              flightNumber: f.flightNumber.trim().toUpperCase(),
              from: f.from.trim().toUpperCase(),
              to: f.to.trim().toUpperCase(),
            },
          }),
        ),
      `Flight ${f.flightNumber.toUpperCase()} created. Add its cabins next.`,
    );
    if (ok) {
      setOpen(false);
      setF({
        flightNumber: "",
        from: "",
        to: "",
        departureLocal: "",
        arrivalLocal: "",
      });
    }
  }

  return (
    <div className="grid gap-3">
      <div>
        <Button onClick={() => setOpen((o) => !o)} aria-expanded={open}>
          <Plus /> New flight
        </Button>
      </div>
      <Reveal open={open}>
        <form
          onSubmit={submit}
          className="grid grid-cols-2 gap-3 rounded-[20px] border bg-card p-5 text-card-foreground lg:grid-cols-[0.8fr_0.6fr_0.6fr_1.2fr_1.2fr_auto] lg:items-end"
        >
          <FormField
            label="Flight number"
            htmlFor="nf-number"
            className="col-span-2 lg:col-span-1"
          >
            <Input
              id="nf-number"
              value={f.flightNumber}
              onChange={(e) => setF({ ...f, flightNumber: e.target.value })}
              placeholder="NP101"
              required
              className={`${FIELD_TILE_COMPACT} font-mono uppercase`}
            />
          </FormField>
          <FormField label="From" htmlFor="nf-from">
            <Input
              id="nf-from"
              list="airport-codes"
              maxLength={3}
              value={f.from}
              onChange={(e) => setF({ ...f, from: e.target.value })}
              placeholder="CAI"
              required
              className={`${FIELD_TILE_COMPACT} font-mono uppercase`}
            />
          </FormField>
          <FormField label="To" htmlFor="nf-to">
            <Input
              id="nf-to"
              list="airport-codes"
              maxLength={3}
              value={f.to}
              onChange={(e) => setF({ ...f, to: e.target.value })}
              placeholder="DXB"
              required
              className={`${FIELD_TILE_COMPACT} font-mono uppercase`}
            />
          </FormField>
          <FormField label="Departs (local)" htmlFor="nf-dep">
            <Input
              id="nf-dep"
              type="datetime-local"
              value={f.departureLocal}
              onChange={(e) => setF({ ...f, departureLocal: e.target.value })}
              required
              className={`${FIELD_TILE_COMPACT} tabular-nums`}
            />
          </FormField>
          <FormField label="Arrives (local)" htmlFor="nf-arr">
            <Input
              id="nf-arr"
              type="datetime-local"
              min={f.departureLocal || undefined}
              value={f.arrivalLocal}
              onChange={(e) => setF({ ...f, arrivalLocal: e.target.value })}
              required
              className={`${FIELD_TILE_COMPACT} tabular-nums`}
            />
          </FormField>
          <Button
            type="submit"
            disabled={pending || Object.values(f).some((v) => !v.trim())}
            className="col-span-2 h-10 lg:col-span-1"
          >
            Create flight
          </Button>
        </form>
      </Reveal>
    </div>
  );
}

/**
 * One flight of my airline: route, local times, status, each cabin with
 * seats (booked, held, free) and price. A Scheduled flight can have its
 * airports or times changed (FLT-05), cabins added or edited (FLT-04,
 * FLT-05), and be cancelled (FLT-06).
 */
export function FlightManager({ flight }: { flight: Flight }) {
  const { run, pending } = useMutate();
  const [panel, setPanel] = useState<"edit" | "cabin" | null>(null);
  const [times, setTimes] = useState({
    from: flight.from.code,
    to: flight.to.code,
    departureLocal: localInput(flight.departure.local),
    arrivalLocal: localInput(flight.arrival.local),
  });
  const scheduled = flight.status === "Scheduled";
  const used = new Set(flight.cabins.map((c) => c.category));
  const free = CABINS.filter((c) => !used.has(c));

  return (
    <article className="grid gap-4 rounded-[20px] border bg-card p-5 text-card-foreground">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="flex flex-wrap items-baseline gap-3">
            <span className="font-heading text-2xl leading-none font-bold">
              {flight.from.code} → {flight.to.code}
            </span>
            <span className="font-mono text-sm font-semibold text-muted-foreground">
              {flight.flightNumber}
            </span>
            {!scheduled && (
              <Badge
                variant={
                  flight.status === "Cancelled" ? "destructive" : "secondary"
                }
              >
                {flight.status}
              </Badge>
            )}
          </p>
          <p className="font-mono text-sm text-muted-foreground tabular-nums">
            {localDate(flight.departure.local)}{" "}
            {localTime(flight.departure.local)} →{" "}
            {localTime(flight.arrival.local)}
            {/* F21: overnight flights say so, like the traveller's cards. */}
            {dayShift(flight.departure.local, flight.arrival.local) && (
              <sup
                className="ml-0.5 text-xs font-bold text-primary"
                title="Arrives on a later day"
              >
                {dayShift(flight.departure.local, flight.arrival.local)}
                <span className="sr-only"> day</span>
              </sup>
            )}{" "}
            · {duration(flight.durationMinutes)} · local times
          </p>
        </div>
        {scheduled && (
          <div className="flex flex-wrap gap-1.5">
            <Button
              variant="outline"
              size="sm"
              aria-expanded={panel === "edit"}
              onClick={() => setPanel(panel === "edit" ? null : "edit")}
            >
              <Pencil /> Times
            </Button>
            {free.length > 0 && (
              <Button
                variant="outline"
                size="sm"
                aria-expanded={panel === "cabin"}
                onClick={() => setPanel(panel === "cabin" ? null : "cabin")}
              >
                <Plus /> Cabin
              </Button>
            )}
            <ConfirmDialog
              title={`Cancel flight ${flight.flightNumber}?`}
              description="It disappears from search. Every confirmed booking is cancelled with a full refund, held seats are released, and passengers are notified. This cannot be undone."
              confirmLabel="Cancel the flight"
              onConfirm={async () => {
                await run(
                  () =>
                    unwrap(
                      api.POST("/api/flights/{id}/cancel", {
                        params: { path: { id: flight._id } },
                      }),
                    ),
                  `Flight ${flight.flightNumber} cancelled; passengers refunded`,
                );
              }}
            >
              <Button variant="ghost" size="sm" className="text-destructive">
                <Ban /> Cancel flight
              </Button>
            </ConfirmDialog>
          </div>
        )}
      </header>

      <Reveal open={panel === "edit"}>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const ok = await run(
              () =>
                unwrap(
                  api.PATCH("/api/flights/{id}", {
                    params: { path: { id: flight._id } },
                    body: {
                      ...(times.from !== flight.from.code && {
                        from: times.from.toUpperCase(),
                      }),
                      ...(times.to !== flight.to.code && {
                        to: times.to.toUpperCase(),
                      }),
                      departureLocal: times.departureLocal,
                      arrivalLocal: times.arrivalLocal,
                    },
                  }),
                ),
              "Flight updated; booked passengers are notified of time changes",
            );
            if (ok) setPanel(null);
          }}
          className="grid grid-cols-2 gap-3 rounded-xl border border-dashed p-4 lg:grid-cols-4"
        >
          <FormField label="From" htmlFor={`ef-from-${flight._id}`}>
            <Input
              id={`ef-from-${flight._id}`}
              list="airport-codes"
              maxLength={3}
              value={times.from}
              onChange={(e) => setTimes({ ...times, from: e.target.value })}
              className={`${FIELD_TILE_COMPACT} font-mono uppercase`}
            />
          </FormField>
          <FormField label="To" htmlFor={`ef-to-${flight._id}`}>
            <Input
              id={`ef-to-${flight._id}`}
              list="airport-codes"
              maxLength={3}
              value={times.to}
              onChange={(e) => setTimes({ ...times, to: e.target.value })}
              className={`${FIELD_TILE_COMPACT} font-mono uppercase`}
            />
          </FormField>
          <FormField label="Departs (local)" htmlFor={`ef-dep-${flight._id}`}>
            <Input
              id={`ef-dep-${flight._id}`}
              type="datetime-local"
              value={times.departureLocal}
              onChange={(e) =>
                setTimes({ ...times, departureLocal: e.target.value })
              }
              className={`${FIELD_TILE_COMPACT} tabular-nums`}
            />
          </FormField>
          <FormField label="Arrives (local)" htmlFor={`ef-arr-${flight._id}`}>
            <Input
              id={`ef-arr-${flight._id}`}
              type="datetime-local"
              value={times.arrivalLocal}
              onChange={(e) =>
                setTimes({ ...times, arrivalLocal: e.target.value })
              }
              className={`${FIELD_TILE_COMPACT} tabular-nums`}
            />
          </FormField>
          <p className="col-span-2 text-sm text-muted-foreground lg:col-span-3">
            Airports cannot change once the flight has bookings.
          </p>
          <div className="col-span-2 flex justify-end gap-2 lg:col-span-1">
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setPanel(null)}
            >
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={pending}>
              Save
            </Button>
          </div>
        </form>
      </Reveal>

      <Reveal open={panel === "cabin"}>
        <AddCabinForm
          flightId={flight._id}
          free={free}
          onDone={() => setPanel(null)}
        />
      </Reveal>

      {flight.cabins.length ? (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {flight.cabins.map((c) => (
            <CabinTile
              key={c._id}
              flightId={flight._id}
              cabin={c}
              editable={scheduled}
            />
          ))}
        </ul>
      ) : (
        <p className="rounded-xl border-2 border-dashed px-4 py-3 text-sm text-muted-foreground">
          No cabins yet, so nobody can book this flight. Add at least one.
        </p>
      )}
    </article>
  );
}

function CabinTile({
  flightId,
  cabin,
  editable,
}: {
  flightId: string;
  cabin: Cabin;
  editable: boolean;
}) {
  const { run, pending } = useMutate();
  const [editing, setEditing] = useState(false);
  const [price, setPrice] = useState(String(cabin.price / 100));
  const [seats, setSeats] = useState(String(cabin.totalSeats));
  const taken = cabin.bookedSeats + cabin.heldSeats;
  const pct = (n: number) =>
    cabin.totalSeats ? `${(n / cabin.totalSeats) * 100}%` : "0%";

  return (
    <li className="grid content-start gap-2.5 rounded-2xl bg-muted p-4">
      <p className="flex items-baseline justify-between gap-2">
        <span className="font-bold">{cabin.category}</span>
        <span className="font-heading text-base font-bold tabular-nums">
          {money(cabin.price)}
        </span>
      </p>
      <span
        aria-hidden
        className="flex h-2 overflow-hidden rounded-full bg-card"
      >
        <span
          className="bg-primary"
          style={{ width: pct(cabin.bookedSeats) }}
        />
        <span className="bg-accent" style={{ width: pct(cabin.heldSeats) }} />
      </span>
      <p className="flex items-center gap-1.5 font-mono text-xs text-muted-foreground tabular-nums">
        <Users className="size-3.5" aria-hidden />
        {cabin.availableSeats}/{cabin.totalSeats} free · {cabin.bookedSeats}{" "}
        booked
        {cabin.heldSeats > 0 && ` · ${cabin.heldSeats} held`}
      </p>
      <p className="font-mono text-xs text-muted-foreground">
        {cabin.freeBags} × {cabin.maxKgPerBag} kg free
      </p>
      {editable &&
        (editing ? (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const ok = await run(
                () =>
                  unwrap(
                    api.PATCH("/api/flights/{id}/cabins/{cabinId}", {
                      params: { path: { id: flightId, cabinId: cabin._id } },
                      body: { price: cents(price), totalSeats: Number(seats) },
                    }),
                  ),
                `${cabin.category} saved`,
              );
              if (ok) setEditing(false);
            }}
            className="grid grid-cols-2 gap-2"
          >
            <FormField
              label={`Price (${PLATFORM_CURRENCY_SYMBOL})`}
              htmlFor={`cp-${cabin._id}`}
            >
              <Input
                id={`cp-${cabin._id}`}
                type="number"
                min={0.01}
                step="0.01"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className={cn(
                  FIELD_TILE_COMPACT,
                  "bg-card tabular-nums dark:bg-card",
                )}
              />
            </FormField>
            <FormField label="Seats" htmlFor={`cs-${cabin._id}`}>
              <Input
                id={`cs-${cabin._id}`}
                type="number"
                min={Math.max(1, taken)}
                value={seats}
                onChange={(e) => setSeats(e.target.value)}
                className={cn(
                  FIELD_TILE_COMPACT,
                  "bg-card tabular-nums dark:bg-card",
                )}
              />
            </FormField>
            <Button type="submit" size="sm" disabled={pending}>
              Save
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setEditing(false)}
            >
              Cancel
            </Button>
          </form>
        ) : (
          <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
            <Pencil /> Price or seats
          </Button>
        ))}
    </li>
  );
}

/** FLT-04: one more cabin class, each class at most once per flight. */
function AddCabinForm({
  flightId,
  free,
  onDone,
}: {
  flightId: string;
  free: CabinCategory[];
  onDone: () => void;
}) {
  const { run, pending } = useMutate();
  const [c, setC] = useState({
    category: free[0],
    seats: "",
    price: "",
    bags: "1",
    kg: "23",
  });

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        const ok = await run(
          () =>
            unwrap(
              api.POST("/api/flights/{id}/cabins", {
                params: { path: { id: flightId } },
                body: {
                  category: c.category,
                  totalSeats: Number(c.seats),
                  price: cents(c.price),
                  freeBags: Number(c.bags),
                  maxKgPerBag: Number(c.kg),
                },
              }),
            ),
          `${c.category} added`,
        );
        if (ok) onDone();
      }}
      className="grid grid-cols-2 gap-3 rounded-xl border border-dashed p-4 lg:grid-cols-[1.2fr_0.7fr_0.8fr_0.6fr_0.6fr_auto] lg:items-end"
    >
      <FormField
        label="Cabin"
        htmlFor={`ac-cat-${flightId}`}
        className="col-span-2 lg:col-span-1"
      >
        <NativeSelect
          id={`ac-cat-${flightId}`}
          value={c.category}
          onChange={(e) =>
            setC({ ...c, category: e.target.value as CabinCategory })
          }
          className={FIELD_TILE_COMPACT}
        >
          {free.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </NativeSelect>
      </FormField>
      <FormField label="Seats" htmlFor={`ac-seats-${flightId}`}>
        <Input
          id={`ac-seats-${flightId}`}
          type="number"
          min={1}
          value={c.seats}
          onChange={(e) => setC({ ...c, seats: e.target.value })}
          className={`${FIELD_TILE_COMPACT} tabular-nums`}
        />
      </FormField>
      <FormField
        label={`Price (${PLATFORM_CURRENCY_SYMBOL})`}
        htmlFor={`ac-price-${flightId}`}
      >
        <Input
          id={`ac-price-${flightId}`}
          type="number"
          min={0.01}
          step="0.01"
          value={c.price}
          onChange={(e) => setC({ ...c, price: e.target.value })}
          className={`${FIELD_TILE_COMPACT} tabular-nums`}
        />
      </FormField>
      <FormField label="Free bags" htmlFor={`ac-bags-${flightId}`}>
        <Input
          id={`ac-bags-${flightId}`}
          type="number"
          min={0}
          value={c.bags}
          onChange={(e) => setC({ ...c, bags: e.target.value })}
          className={`${FIELD_TILE_COMPACT} tabular-nums`}
        />
      </FormField>
      <FormField label="Kg per bag" htmlFor={`ac-kg-${flightId}`}>
        <Input
          id={`ac-kg-${flightId}`}
          type="number"
          min={1}
          value={c.kg}
          onChange={(e) => setC({ ...c, kg: e.target.value })}
          className={`${FIELD_TILE_COMPACT} tabular-nums`}
        />
      </FormField>
      <Button
        type="submit"
        disabled={pending || !c.seats || !c.price}
        className="col-span-2 h-10 lg:col-span-1"
      >
        Add cabin
      </Button>
    </form>
  );
}
