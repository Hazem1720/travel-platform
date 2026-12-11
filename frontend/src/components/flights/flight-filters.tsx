"use client";

import { useState } from "react";
import { ChevronDown, SlidersHorizontal } from "lucide-react";

import { FormField } from "@/components/common/form-field";
import { NativeSelect } from "@/components/common/native-select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SORTS, type FlightSearch } from "@/lib/flights/search";
import { cn } from "@/lib/utils";
import { FIELD_TILE } from "@/lib/field-styles";
import { PLATFORM_CURRENCY_SYMBOL } from "@/lib/money";

/**
 * FLT-15: price range (inclusive, in dollars) and sort. Keeps every other
 * search field as hidden inputs, so applying a filter never loses the search.
 * On phones it folds behind one "Filter and sort" row, so the first fare is
 * on screen straight after a search (GEN-15); it opens by itself when a
 * filter is set or wrong.
 */
export function FlightFilters({
  search,
  error,
}: {
  search: FlightSearch;
  error: string | null;
}) {
  const keep: [string, string][] = [
    ["from", search.from],
    ["to", search.to],
    ["date", search.date],
    ["returnDate", search.returnDate],
    ["adults", String(search.adults)],
    ["children", String(search.children)],
    ["infants", String(search.infants)],
    ["cabin", search.cabin],
  ];

  const active = !!(search.minPrice || search.maxPrice);
  const [open, setOpen] = useState(active || !!error);
  const sortLabel = SORTS.find((s) => s.value === search.sort)?.label;
  const range = active
    ? ` · from ${search.minPrice ? `$${search.minPrice}` : "any"} to ${search.maxPrice ? `$${search.maxPrice}` : "any"}`
    : "";

  return (
    <div className="grid gap-3">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="flight-filters"
        onClick={() => setOpen((o) => !o)}
        className="flex min-h-11 cursor-pointer items-center gap-3 rounded-[20px] border bg-card px-4 py-2 text-left text-sm sm:hidden"
      >
        <SlidersHorizontal
          className="size-4 shrink-0 text-primary"
          aria-hidden
        />
        <span className="min-w-0 flex-1">
          <span className="font-bold">Filter and sort</span>
          <span className="block truncate text-muted-foreground">
            {sortLabel}
            {range}
          </span>
        </span>
        <ChevronDown
          aria-hidden
          className={cn(
            "size-4 shrink-0 transition-transform duration-200",
            open && "rotate-180",
          )}
        />
      </button>
      <form
        id="flight-filters"
        action="/flights"
        method="get"
        className={cn(
          "grid-cols-2 gap-x-3 gap-y-4 rounded-[20px] border bg-card p-4 sm:grid sm:grid-cols-[1fr_1fr_1.4fr_auto] sm:items-end sm:gap-4 sm:p-5",
          open ? "grid" : "hidden",
        )}
      >
        {keep
          .filter(([, value]) => value !== "")
          .map(([name, value]) => (
            <input key={name} type="hidden" name={name} value={value} />
          ))}
        <FormField
          label={`Min price (${PLATFORM_CURRENCY_SYMBOL})`}
          htmlFor="minPrice"
          errors={error ? [error] : undefined}
        >
          <Input
            id="minPrice"
            name="minPrice"
            type="number"
            min={0}
            step="0.01"
            inputMode="decimal"
            defaultValue={search.minPrice}
            placeholder="No minimum"
            aria-invalid={!!error}
            className={FIELD_TILE}
          />
        </FormField>
        <FormField
          label={`Max price (${PLATFORM_CURRENCY_SYMBOL})`}
          htmlFor="maxPrice"
        >
          <Input
            id="maxPrice"
            name="maxPrice"
            type="number"
            min={0}
            step="0.01"
            inputMode="decimal"
            defaultValue={search.maxPrice}
            placeholder="No maximum"
            aria-invalid={!!error}
            className={FIELD_TILE}
          />
        </FormField>
        <FormField
          label="Sort by"
          htmlFor="sort"
          className="col-span-2 sm:col-span-1"
        >
          <NativeSelect
            id="sort"
            name="sort"
            defaultValue={search.sort}
            className={FIELD_TILE}
          >
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <Button
          type="submit"
          className="col-span-2 h-11 rounded-xl px-5 font-bold sm:col-span-1"
        >
          <SlidersHorizontal /> Apply
        </Button>
      </form>
    </div>
  );
}
