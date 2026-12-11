"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";

import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { FormField } from "@/components/common/form-field";
import { NativeSelect } from "@/components/common/native-select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api, unwrap } from "@/lib/api/client";
import {
  CURRENCIES,
  TRANSPORT_MODES,
  type Currency,
} from "@/lib/itineraries/edit";
import { cityName, type TransportCost } from "@/lib/itineraries/public";
import { formatAmount } from "@/lib/money";

import { Reveal } from "./reveal";
import { useMutate } from "./use-mutate";
import { FIELD_TILE_COMPACT } from "@/lib/field-styles";

type City = { id: string; name: string };

/**
 * ITN-05: one more day at the end, in a city. Its date follows from the
 * start date; the first day defaults to the trip's first city.
 */
export function AddDayForm({
  itineraryId,
  cities,
  lastCityId,
  dayCount,
}: {
  itineraryId: string;
  cities: City[];
  lastCityId: string | null;
  dayCount: number;
}) {
  const { run, pending } = useMutate();
  const [cityId, setCityId] = useState(lastCityId ?? cities[0]?.id ?? "");

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        run(
          () =>
            unwrap(
              api.POST("/api/itineraries/{id}/days", {
                params: { path: { id: itineraryId } },
                body: { cityId },
              }),
            ),
          `Day ${dayCount + 1} added`,
        );
      }}
      className="flex flex-wrap items-end gap-3 rounded-[20px] border-2 border-dashed bg-card p-4 text-card-foreground sm:p-5"
    >
      <FormField
        label={`Day ${dayCount + 1} in`}
        htmlFor="new-day-city"
        className="min-w-48 flex-1"
      >
        <NativeSelect
          id="new-day-city"
          value={cityId}
          onChange={(e) => setCityId(e.target.value)}
          className={FIELD_TILE_COMPACT}
        >
          {cities.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </NativeSelect>
      </FormField>
      <Button type="submit" disabled={pending || !cityId} className="font-bold">
        <Plus /> Add a day
      </Button>
    </form>
  );
}

/**
 * ITN-16: getting between cities (mode, from, to, amount, currency, day).
 * It counts towards the intercity transport category of the budget.
 */
export function TransportCosts({
  itineraryId,
  costs,
  cities,
  days,
  currency,
}: {
  itineraryId: string;
  costs: TransportCost[];
  cities: City[];
  days: { _id: string; number: number; cityId: string }[];
  currency: string;
}) {
  const { run, pending } = useMutate();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState("train");
  const [from, setFrom] = useState(days[0]?.cityId ?? cities[0]?.id ?? "");
  const [to, setTo] = useState(days.at(-1)?.cityId ?? cities[0]?.id ?? "");
  const [amount, setAmount] = useState("");
  const [cur, setCur] = useState(currency);
  const [dayId, setDayId] = useState(days[0]?._id ?? "");
  const dayNumber = new Map(days.map((d) => [d._id, d.number]));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const ok = await run(
      () =>
        unwrap(
          api.POST("/api/itineraries/{id}/transport-costs", {
            params: { path: { id: itineraryId } },
            body: {
              mode: mode as (typeof TRANSPORT_MODES)[number]["value"],
              fromCityId: from,
              toCityId: to,
              amount: Number(amount),
              currency: cur as Currency,
              dayId,
            },
          }),
        ),
      "Transport added",
    );
    if (ok) {
      setOpen(false);
      setAmount("");
    }
  }

  return (
    <section
      aria-labelledby="transport-title"
      className="rounded-[20px] border bg-card p-5 text-card-foreground"
    >
      <div className="flex items-center justify-between gap-3">
        <h2
          id="transport-title"
          className="font-sans text-lg font-bold tracking-normal"
        >
          Between cities
        </h2>
        <Button
          variant="outline"
          size="sm"
          aria-expanded={open}
          disabled={!days.length}
          onClick={() => setOpen((o) => !o)}
        >
          <Plus /> Add
        </Button>
      </div>
      {costs.length ? (
        <ul className="mt-3 divide-y divide-dashed text-sm">
          {costs.map((t) => (
            <li key={t._id} className="flex items-center gap-3 py-2">
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">
                  {cityName(t.fromCityId)} to {cityName(t.toCityId)}
                </span>
                <span className="text-muted-foreground capitalize">
                  {t.mode}
                  {dayNumber.has(t.dayId) && ` · day ${dayNumber.get(t.dayId)}`}
                </span>
              </span>
              <span className="font-mono tabular-nums">
                {formatAmount(t.amount, t.currency)}
              </span>
              <ConfirmDialog
                title={`Delete ${cityName(t.fromCityId)} to ${cityName(t.toCityId)}?`}
                description="The cost comes off the trip's budget."
                confirmLabel="Delete cost"
                onConfirm={async () => {
                  await run(() =>
                    unwrap(
                      api.DELETE("/api/transport-costs/{id}", {
                        params: { path: { id: t._id } },
                      }),
                    ),
                  );
                }}
              >
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-11 text-destructive sm:size-8"
                  aria-label={`Delete ${cityName(t.fromCityId)} to ${cityName(t.toCityId)}`}
                  disabled={pending}
                >
                  <Trash2 />
                </Button>
              </ConfirmDialog>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-muted-foreground">
          {days.length
            ? "Trains, flights or drives from one city to the next."
            : "Add a day first."}
        </p>
      )}

      <Reveal open={open}>
        <form onSubmit={submit} className="mt-4 grid grid-cols-2 gap-3">
          <FormField label="From" htmlFor="tc-from">
            <NativeSelect
              id="tc-from"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className={FIELD_TILE_COMPACT}
            >
              {cities.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <FormField label="To" htmlFor="tc-to">
            <NativeSelect
              id="tc-to"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className={FIELD_TILE_COMPACT}
            >
              {cities.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <FormField label="By" htmlFor="tc-mode">
            <NativeSelect
              id="tc-mode"
              value={mode}
              onChange={(e) => setMode(e.target.value)}
              className={FIELD_TILE_COMPACT}
            >
              {TRANSPORT_MODES.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <FormField label="On" htmlFor="tc-day">
            <NativeSelect
              id="tc-day"
              value={dayId}
              onChange={(e) => setDayId(e.target.value)}
              className={FIELD_TILE_COMPACT}
            >
              {days.map((d) => (
                <option key={d._id} value={d._id}>
                  Day {d.number}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <FormField label="Cost" htmlFor="tc-amount" className="col-span-2">
            <div className="flex gap-2">
              <Input
                id="tc-amount"
                type="number"
                min={0}
                step="0.01"
                inputMode="decimal"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
                className={`${FIELD_TILE_COMPACT} tabular-nums`}
              />
              <NativeSelect
                aria-label="Currency"
                value={cur}
                onChange={(e) => setCur(e.target.value)}
                className={`${FIELD_TILE_COMPACT} w-28`}
              >
                {CURRENCIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </NativeSelect>
            </div>
          </FormField>
          <div className="col-span-2 flex gap-2">
            <Button
              type="submit"
              size="sm"
              disabled={pending || amount === "" || from === to}
            >
              Add transport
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
