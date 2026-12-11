import { SlidersHorizontal } from "lucide-react";

import { FormField } from "@/components/common/form-field";
import { NativeSelect } from "@/components/common/native-select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { HOTEL_SORTS, RATINGS, type HotelSearch } from "@/lib/hotels/search";
import { FIELD_TILE } from "@/lib/field-styles";
import { PLATFORM_CURRENCY_SYMBOL } from "@/lib/money";

/**
 * HTL-12: price per night (inclusive, in dollars), minimum guest rating and
 * sort. Keeps the search as hidden inputs, so a filter never loses it.
 */
export function HotelFilters({
  search,
  error,
}: {
  search: HotelSearch;
  error: string | null;
}) {
  const keep: [string, string][] = [
    ["where", search.where],
    ["checkIn", search.checkIn],
    ["checkOut", search.checkOut],
    ["guests", String(search.guests)],
    ["rooms", String(search.rooms)],
  ];

  return (
    <form
      action="/hotels"
      method="get"
      className="grid grid-cols-2 gap-x-3 gap-y-4 rounded-[20px] border bg-card p-4 sm:p-5 lg:grid-cols-[1fr_1fr_1.2fr_1.2fr_auto] lg:items-end lg:gap-4"
    >
      {keep.map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <FormField
        label={`Min per night (${PLATFORM_CURRENCY_SYMBOL})`}
        htmlFor="minPrice"
        errors={error ? [error] : undefined}
      >
        <Input
          id="minPrice"
          name="minPrice"
          type="number"
          min={0}
          step="1"
          inputMode="decimal"
          defaultValue={search.minPrice}
          placeholder="No minimum"
          aria-invalid={!!error}
          className={FIELD_TILE}
        />
      </FormField>
      <FormField
        label={`Max per night (${PLATFORM_CURRENCY_SYMBOL})`}
        htmlFor="maxPrice"
      >
        <Input
          id="maxPrice"
          name="maxPrice"
          type="number"
          min={0}
          step="1"
          inputMode="decimal"
          defaultValue={search.maxPrice}
          placeholder="No maximum"
          aria-invalid={!!error}
          className={FIELD_TILE}
        />
      </FormField>
      <FormField label="Guest rating" htmlFor="minRating">
        <NativeSelect
          id="minRating"
          name="minRating"
          defaultValue={search.minRating}
          className={FIELD_TILE}
        >
          {RATINGS.map((r) => (
            <option key={r.value} value={r.value}>
              {r.label}
            </option>
          ))}
        </NativeSelect>
      </FormField>
      <FormField label="Sort by" htmlFor="sort">
        <NativeSelect
          id="sort"
          name="sort"
          defaultValue={search.sort}
          className={FIELD_TILE}
        >
          {HOTEL_SORTS.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </NativeSelect>
      </FormField>
      <Button
        type="submit"
        className="col-span-2 h-11 rounded-xl px-5 font-bold lg:col-span-1"
      >
        <SlidersHorizontal /> Apply
      </Button>
    </form>
  );
}
