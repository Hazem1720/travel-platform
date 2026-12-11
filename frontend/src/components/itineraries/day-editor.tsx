"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2, Wallet } from "lucide-react";

import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { FormField } from "@/components/common/form-field";
import { TimeSelect } from "@/components/common/time-select";
import { NativeSelect } from "@/components/common/native-select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { api, unwrap } from "@/lib/api/client";
import { destinationByCity } from "@/lib/destinations";
import {
  CURRENCIES,
  DAY_CATEGORIES,
  type Currency,
  type DayCategory,
} from "@/lib/itineraries/edit";
import {
  CATEGORY_LABELS,
  cityName,
  tripDate,
  type Activity,
  type Day,
} from "@/lib/itineraries/public";
import { formatAmount } from "@/lib/money";

import { ActivityPhotos } from "./activity-photos";
import { Reveal } from "./reveal";
import { useMutate } from "./use-mutate";
import { FIELD_TILE_COMPACT } from "@/lib/field-styles";

type City = { id: string; name: string };

/**
 * One day of my trip, the editable twin of the public day ticket: the day
 * number and city on a teal stub; its city, notes, activities (ITN-10) and
 * budget entries (ITN-14) on the paper; move it up or down (ITN-08) or
 * delete it (ITN-07). Every change goes to the backend, which renumbers the
 * days and recalculates the dates and totals; the page then refreshes.
 */
export function DayEditor({
  itineraryId,
  day,
  dayCount,
  cities,
  dayTotal,
  currency,
}: {
  itineraryId: string;
  day: Day;
  dayCount: number;
  cities: City[];
  dayTotal: string | null;
  currency: string;
}) {
  const { run, pending } = useMutate();
  const [notes, setNotes] = useState(day.notes);
  // F44: notes save on blur; say so instead of saving silently.
  const [noteState, setNoteState] = useState<"idle" | "saving" | "saved">(
    "idle",
  );
  const [adding, setAdding] = useState<"activity" | "budget" | null>(null);
  const [editingActivity, setEditingActivity] = useState<string | null>(null);
  const place = destinationByCity(day.cityId);
  const path = { id: itineraryId, dayId: day._id };
  const activities = [...day.activities].sort((a, b) =>
    (a.time ?? "99").localeCompare(b.time ?? "99"),
  );

  const updateDay = (body: { cityId?: string; notes?: string }) =>
    run(() =>
      unwrap(
        api.PATCH("/api/itineraries/{id}/days/{dayId}", {
          params: { path },
          body,
        }),
      ),
    );

  const move = (newPosition: number) =>
    run(() =>
      unwrap(
        api.PATCH("/api/itineraries/{id}/days/reorder", {
          params: { path: { id: itineraryId } },
          body: { dayId: day._id, newPosition },
        }),
      ),
    );

  return (
    <article className="grid overflow-hidden rounded-[22px] bg-card text-card-foreground shadow-[0_18px_30px_-26px_color-mix(in_oklch,var(--shadow-ink),transparent_35%)] sm:grid-cols-[150px_minmax(0,1fr)]">
      <div className="relative grid content-between gap-4 bg-chrome px-5 py-5 text-chrome-foreground sm:ticket-notch sm:[--notch-x:100%]">
        <div className="grid gap-1">
          <p className="font-mono text-[11px] font-semibold tracking-[0.12em] text-chrome-muted uppercase">
            Day {day.number}
          </p>
          <p className="font-heading text-3xl leading-none font-extrabold">
            {place?.code ?? cityName(day.cityId).slice(0, 3).toUpperCase()}
          </p>
          <p className="font-semibold">{cityName(day.cityId)}</p>
          <p className="font-mono text-xs text-chrome-muted tabular-nums">
            {tripDate(day.date)}
          </p>
        </div>
        <div className="flex gap-1.5">
          <button
            type="button"
            aria-label={`Move day ${day.number} earlier`}
            disabled={pending || day.number === 1}
            onClick={() => move(day.number - 1)}
            className="grid size-9 cursor-pointer place-items-center rounded-lg border border-chrome-foreground/40 transition-colors duration-150 ease-out hover:bg-chrome-foreground/10 focus-visible:ring-4 focus-visible:ring-accent/60 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-35"
          >
            <ArrowUp className="size-4" />
          </button>
          <button
            type="button"
            aria-label={`Move day ${day.number} later`}
            disabled={pending || day.number === dayCount}
            onClick={() => move(day.number + 1)}
            className="grid size-9 cursor-pointer place-items-center rounded-lg border border-chrome-foreground/40 transition-colors duration-150 ease-out hover:bg-chrome-foreground/10 focus-visible:ring-4 focus-visible:ring-accent/60 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-35"
          >
            <ArrowDown className="size-4" />
          </button>
        </div>
      </div>

      <div className="grid content-start gap-4 p-5">
        <div className="flex flex-wrap items-end gap-3">
          <FormField
            label="City"
            htmlFor={`city-${day._id}`}
            className="min-w-48 flex-1"
          >
            <NativeSelect
              id={`city-${day._id}`}
              value={day.cityId}
              disabled={pending}
              onChange={(e) => updateDay({ cityId: e.target.value })}
              className={FIELD_TILE_COMPACT}
            >
              {cities.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <ConfirmDialog
            title={`Delete day ${day.number}?`}
            description="Its activities and budget go with it. The days after it move up and their dates change."
            confirmLabel="Delete day"
            onConfirm={async () => {
              await run(
                () =>
                  unwrap(
                    api.DELETE("/api/itineraries/{id}/days/{dayId}", {
                      params: { path },
                    }),
                  ),
                `Day ${day.number} deleted`,
              );
            }}
          >
            <Button variant="ghost" size="sm" className="text-destructive">
              <Trash2 /> Delete day
            </Button>
          </ConfirmDialog>
        </div>

        <FormField
          label="Notes"
          htmlFor={`notes-${day._id}`}
          hint={
            <span aria-live="polite">
              {noteState === "saving"
                ? "Saving…"
                : noteState === "saved"
                  ? "Saved"
                  : "Saved when you click away."}
            </span>
          }
        >
          <Textarea
            id={`notes-${day._id}`}
            value={notes}
            maxLength={2000}
            placeholder="Anything to remember for this day"
            onChange={(e) => {
              setNotes(e.target.value);
              setNoteState("idle");
            }}
            onBlur={async () => {
              if (notes === day.notes) return;
              setNoteState("saving");
              const ok = await updateDay({ notes });
              setNoteState(ok ? "saved" : "idle");
            }}
          />
        </FormField>

        <section aria-label={`Activities on day ${day.number}`}>
          {activities.length > 0 && (
            <ul className="divide-y divide-dashed border-y border-dashed">
              {activities.map((a) => (
                <li key={a._id} className="py-3">
                  <div className="grid grid-cols-[3.5rem_minmax(0,1fr)_auto] items-baseline gap-3">
                    <span className="font-mono text-sm font-semibold text-primary tabular-nums">
                      {a.time ?? "--:--"}
                    </span>
                    <span className="min-w-0">
                      <span className="block font-bold">{a.name}</span>
                      {a.description && (
                        <span className="block text-sm text-pretty text-muted-foreground">
                          {a.description}
                        </span>
                      )}
                    </span>
                    <span className="flex items-center gap-1">
                      {a.cost && (
                        <span className="mr-2 font-mono text-sm tabular-nums">
                          {formatAmount(a.cost.amount, a.cost.currency)}
                        </span>
                      )}
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Edit ${a.name}`}
                        onClick={() =>
                          setEditingActivity((id) =>
                            id === a._id ? null : a._id,
                          )
                        }
                      >
                        <Pencil />
                      </Button>
                      <ConfirmDialog
                        title={`Delete ${a.name}?`}
                        confirmLabel="Delete activity"
                        onConfirm={async () => {
                          await run(() =>
                            unwrap(
                              api.DELETE("/api/activities/{id}", {
                                params: { path: { id: a._id } },
                              }),
                            ),
                          );
                        }}
                      >
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Delete ${a.name}`}
                          className="text-destructive"
                        >
                          <Trash2 />
                        </Button>
                      </ConfirmDialog>
                    </span>
                  </div>
                  <ActivityPhotos
                    activityId={a._id}
                    name={a.name}
                    images={a.images ?? []}
                  />
                  <Reveal open={editingActivity === a._id}>
                    <ActivityForm
                      activity={a}
                      currency={currency}
                      onCancel={() => setEditingActivity(null)}
                      onSave={async (body) => {
                        const ok = await run(() =>
                          unwrap(
                            api.PATCH("/api/activities/{id}", {
                              params: { path: { id: a._id } },
                              body,
                            }),
                          ),
                        );
                        if (ok) setEditingActivity(null);
                      }}
                    />
                  </Reveal>
                </li>
              ))}
            </ul>
          )}
        </section>

        {day.budgets.length > 0 && (
          <ul
            aria-label={`Budget for day ${day.number}`}
            className="grid gap-1.5 rounded-xl bg-muted p-3 text-sm"
          >
            {day.budgets.map((b) => (
              <li key={b._id} className="flex items-center gap-3">
                <Wallet className="size-4 shrink-0 text-primary" aria-hidden />
                <span className="font-semibold">
                  {CATEGORY_LABELS[b.category]}
                </span>
                {b.note && (
                  <span className="truncate text-muted-foreground">
                    {b.note}
                  </span>
                )}
                <span className="ml-auto font-mono tabular-nums">
                  {formatAmount(b.amount, b.currency)}
                </span>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-11 text-destructive sm:size-8"
                  aria-label={`Delete ${CATEGORY_LABELS[b.category]} entry`}
                  disabled={pending}
                  onClick={() =>
                    run(() =>
                      unwrap(
                        api.DELETE("/api/budgets/{id}", {
                          params: { path: { id: b._id } },
                        }),
                      ),
                    )
                  }
                >
                  <Trash2 />
                </Button>
              </li>
            ))}
          </ul>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            aria-expanded={adding === "activity"}
            onClick={() =>
              setAdding((a) => (a === "activity" ? null : "activity"))
            }
          >
            <Plus /> Activity
          </Button>
          <Button
            variant="outline"
            size="sm"
            aria-expanded={adding === "budget"}
            onClick={() => setAdding((a) => (a === "budget" ? null : "budget"))}
          >
            <Plus /> Budget entry
          </Button>
          {dayTotal && (
            <span className="ml-auto text-sm font-semibold">
              Day total{" "}
              <span className="font-mono tabular-nums">{dayTotal}</span>
            </span>
          )}
        </div>

        <Reveal open={adding === "activity"}>
          <ActivityForm
            currency={currency}
            onCancel={() => setAdding(null)}
            onSave={async (body) => {
              const ok = await run(
                () =>
                  unwrap(
                    api.POST("/api/itineraries/{id}/days/{dayId}/activities", {
                      params: { path },
                      body,
                    }),
                  ),
                "Activity added",
              );
              if (ok) setAdding(null);
            }}
          />
        </Reveal>
        <Reveal open={adding === "budget"}>
          <BudgetForm
            uid={day._id}
            currency={currency}
            onCancel={() => setAdding(null)}
            onSave={async (body) => {
              const ok = await run(
                () =>
                  unwrap(
                    api.POST("/api/itineraries/{id}/days/{dayId}/budgets", {
                      params: { path },
                      body,
                    }),
                  ),
                "Budget entry added",
              );
              if (ok) setAdding(null);
            }}
          />
        </Reveal>
      </div>
    </article>
  );
}

type ActivityBody = {
  name: string;
  description: string;
  time: string | null;
  cost: { amount: number; currency: Currency } | null;
};

/** ITN-10: name, optional time, optional cost, description. */
function ActivityForm({
  activity,
  currency,
  onSave,
  onCancel,
}: {
  activity?: Activity;
  currency: string;
  onSave: (body: ActivityBody) => Promise<void>;
  onCancel: () => void;
}) {
  const id = activity?._id ?? "new";
  const [name, setName] = useState(activity?.name ?? "");
  const [time, setTime] = useState(activity?.time ?? "");
  const [amount, setAmount] = useState(
    activity?.cost ? String(activity.cost.amount) : "",
  );
  const [cur, setCur] = useState(activity?.cost?.currency ?? currency);
  const [description, setDescription] = useState(activity?.description ?? "");
  const [saving, setSaving] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    await onSave({
      name: name.trim(),
      description: description.trim(),
      time: time || null,
      cost:
        amount === ""
          ? null
          : { amount: Number(amount), currency: cur as Currency },
    });
    setSaving(false);
  }

  return (
    <form
      onSubmit={submit}
      className="mt-3 grid gap-3 rounded-xl border border-dashed p-4 sm:grid-cols-[minmax(0,1fr)_7rem]"
    >
      <FormField label="Activity" htmlFor={`a-name-${id}`}>
        <Input
          id={`a-name-${id}`}
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={100}
          required
          placeholder="Giza Pyramids"
          className={FIELD_TILE_COMPACT}
        />
      </FormField>
      <FormField label="Time" htmlFor={`a-time-${id}`}>
        <TimeSelect
          id={`a-time-${id}`}
          value={time}
          onChange={setTime}
          step={15}
          emptyLabel="No set time"
          className={`${FIELD_TILE_COMPACT} tabular-nums`}
        />
      </FormField>
      <FormField
        label="Cost (optional)"
        htmlFor={`a-cost-${id}`}
        className="sm:col-span-2"
      >
        <div className="flex gap-2">
          <Input
            id={`a-cost-${id}`}
            type="number"
            min={0}
            step="0.01"
            inputMode="decimal"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="Free"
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
      <FormField
        label="Description (optional)"
        htmlFor={`a-desc-${id}`}
        className="sm:col-span-2"
      >
        <Textarea
          id={`a-desc-${id}`}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={2000}
        />
      </FormField>
      <div className="flex gap-2 sm:col-span-2">
        <Button type="submit" size="sm" disabled={saving || !name.trim()}>
          {activity ? "Save activity" : "Add activity"}
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

/** ITN-14: one non-negative amount in a category and currency. */
function BudgetForm({
  uid,
  currency,
  onSave,
  onCancel,
}: {
  uid: string;
  currency: string;
  onSave: (body: {
    category: DayCategory;
    amount: number;
    currency: Currency;
    note: string;
  }) => Promise<void>;
  onCancel: () => void;
}) {
  const [category, setCategory] = useState<DayCategory>("food");
  const [amount, setAmount] = useState("");
  const [cur, setCur] = useState(currency);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    await onSave({
      category,
      amount: Number(amount),
      currency: cur as Currency,
      note: note.trim(),
    });
    setSaving(false);
  }

  return (
    <form
      onSubmit={submit}
      className="grid gap-3 rounded-xl border border-dashed p-4 sm:grid-cols-2"
    >
      <FormField label="Category" htmlFor={`b-cat-${uid}`}>
        <NativeSelect
          id={`b-cat-${uid}`}
          value={category}
          onChange={(e) => setCategory(e.target.value as DayCategory)}
          className={FIELD_TILE_COMPACT}
        >
          {DAY_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {CATEGORY_LABELS[c]}
            </option>
          ))}
        </NativeSelect>
      </FormField>
      <FormField label="Amount" htmlFor={`b-amount-${uid}`}>
        <div className="flex gap-2">
          <Input
            id={`b-amount-${uid}`}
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
      <FormField
        label="Note (optional)"
        htmlFor={`b-note-${uid}`}
        className="sm:col-span-2"
      >
        <Input
          id={`b-note-${uid}`}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={200}
          placeholder="Dinner on the Nile"
          className={FIELD_TILE_COMPACT}
        />
      </FormField>
      <div className="flex gap-2 sm:col-span-2">
        <Button
          type="submit"
          size="sm"
          disabled={saving || amount === "" || Number(amount) < 0}
        >
          Add entry
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
