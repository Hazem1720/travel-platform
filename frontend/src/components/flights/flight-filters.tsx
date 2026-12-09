import { SlidersHorizontal } from "lucide-react";

import { FormField } from "@/components/common/form-field";
import { NativeSelect } from "@/components/common/native-select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SORTS, type FlightSearch } from "@/lib/flights/search";

const tile =
  "h-11 rounded-xl border-transparent bg-muted px-4 font-semibold shadow-none dark:bg-muted";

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
      className="grid grid-cols-2 gap-x-3 gap-y-4 rounded-[20px] border bg-card p-4 sm:grid-cols-[1fr_1fr_1.4fr_auto] sm:items-end sm:gap-4 sm:p-5"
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
          className={tile}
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
          className={tile}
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
          className={tile}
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
  );
}
