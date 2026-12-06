import { Search } from "lucide-react";

import { FormField } from "@/components/common/form-field";
import { NativeSelect } from "@/components/common/native-select";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { Schema } from "@/lib/api/types";
import { CABINS, type FlightSearch } from "@/lib/flights/search";

type Airport = Schema<"AirportDto">;

/**
 * FLT-11 / FLT-12 / FLT-15. A plain GET form: submitting it changes the URL
 * (/flights?from=...&to=...), and the page renders the results on the
 * server. Works without JavaScript, and every search is a shareable link.
 * Leave "Return date" empty for a one-way trip.
 */
export function FlightSearchForm({
  search,
  airports,
  today,
}: {
  search: FlightSearch;
  airports: Airport[];
  today: string;
}) {
  return (
    <Card>
      <CardContent>
        <form action="/flights" method="get" className="grid gap-5">
          <datalist id="airports">
            {airports.map((a) => (
              <option key={a.code} value={a.code}>
                {a.city ? `${a.city}, ` : ""}
                {a.name}
              </option>
            ))}
          </datalist>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <FormField
              label="From"
              htmlFor="from"
              hint="Airport code, e.g. CAI"
            >
              <Input
                id="from"
                name="from"
                list="airports"
                defaultValue={search.from}
                placeholder="CAI"
                autoComplete="off"
                maxLength={3}
                className="uppercase"
                required
              />
            </FormField>
            <FormField label="To" htmlFor="to" hint="Airport code, e.g. DXB">
              <Input
                id="to"
                name="to"
                list="airports"
                defaultValue={search.to}
                placeholder="DXB"
                autoComplete="off"
                maxLength={3}
                className="uppercase"
                required
              />
            </FormField>
            <FormField
              label="Departure date"
              htmlFor="date"
              hint="Local date at the departure airport"
            >
              <Input
                id="date"
                name="date"
                type="date"
                min={today}
                defaultValue={search.date}
                required
              />
            </FormField>
            <FormField
              label="Return date"
              htmlFor="returnDate"
              hint="Optional: leave empty for one way"
            >
              <Input
                id="returnDate"
                name="returnDate"
                type="date"
                min={search.date || today}
                defaultValue={search.returnDate}
              />
            </FormField>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <FormField label="Adults" htmlFor="adults" hint="12 and over">
              <Input
                id="adults"
                name="adults"
                type="number"
                min={1}
                max={9}
                defaultValue={search.adults}
              />
            </FormField>
            <FormField label="Children" htmlFor="children" hint="2 to 11">
              <Input
                id="children"
                name="children"
                type="number"
                min={0}
                max={9}
                defaultValue={search.children}
              />
            </FormField>
            <FormField
              label="Infants"
              htmlFor="infants"
              hint="Under 2, on a lap"
            >
              <Input
                id="infants"
                name="infants"
                type="number"
                min={0}
                max={9}
                defaultValue={search.infants}
              />
            </FormField>
            <FormField label="Cabin" htmlFor="cabin">
              <NativeSelect id="cabin" name="cabin" defaultValue={search.cabin}>
                <option value="">Any cabin</option>
                {CABINS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </NativeSelect>
            </FormField>
          </div>

          {/* A new search starts again from page 1 with the same sort and
              price filter. */}
          <input type="hidden" name="sort" value={search.sort} />
          {search.minPrice && (
            <input type="hidden" name="minPrice" value={search.minPrice} />
          )}
          {search.maxPrice && (
            <input type="hidden" name="maxPrice" value={search.maxPrice} />
          )}

          <div className="flex justify-end">
            <Button type="submit" size="lg" className="w-full sm:w-auto">
              <Search /> Search flights
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
