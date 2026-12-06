import { SlidersHorizontal } from "lucide-react";

import { FormField } from "@/components/common/form-field";
import { NativeSelect } from "@/components/common/native-select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SORTS, type FlightSearch } from "@/lib/flights/search";

/**
 * FLT-15: price range (inclusive, in dollars) and sort. Keeps every other
 * search field as hidden inputs, so applying a filter never loses the search.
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

  return (
    <form
      action="/flights"
      method="get"
      className="grid gap-4 rounded-xl border bg-card p-4 sm:grid-cols-[1fr_1fr_1.4fr_auto] sm:items-end"
    >
      {keep
        .filter(([, value]) => value !== "")
        .map(([name, value]) => (
          <input key={name} type="hidden" name={name} value={value} />
        ))}
      <FormField
        label="Min price ($)"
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
        />
      </FormField>
      <FormField label="Max price ($)" htmlFor="maxPrice">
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
        />
      </FormField>
      <FormField label="Sort by" htmlFor="sort">
        <NativeSelect id="sort" name="sort" defaultValue={search.sort}>
          {SORTS.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </NativeSelect>
      </FormField>
      <Button type="submit" variant="secondary">
        <SlidersHorizontal /> Apply
      </Button>
    </form>
  );
}
