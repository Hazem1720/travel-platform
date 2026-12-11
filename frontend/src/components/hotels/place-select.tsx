"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";

import type { Country } from "@/lib/hotels/places";

/**
 * The "Staying in" field: the chosen place printed big in Panchang, with an
 * invisible native select laid over it (as on the homepage pass). The select
 * keeps its own normal size, so the OS menu opens at a readable size instead
 * of inheriting the display type.
 */
export function PlaceSelect({
  countries,
  defaultValue,
}: {
  countries: Country[];
  defaultValue: string;
}) {
  const [value, setValue] = useState(defaultValue);
  const label = nameOf(countries, value);

  return (
    <span className="relative flex items-center">
      <span
        aria-hidden
        className={`block truncate pr-10 font-heading text-[clamp(1.5rem,5.4vw,3.2rem)] leading-tight font-extrabold tracking-[-0.02em] ${label ? "" : "text-muted-foreground/45"}`}
      >
        {label ?? "Choose a city"}
      </span>
      <ChevronDown
        aria-hidden
        className="pointer-events-none absolute right-1 size-7 text-primary"
      />
      <select
        id="where"
        name="where"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        required
        aria-label="Staying in"
        className="absolute inset-0 size-full cursor-pointer appearance-none text-base opacity-0"
      >
        <option value="" disabled>
          Choose a city
        </option>
        {countries.map((country) => (
          <optgroup key={country.code} label={country.name}>
            {country.cities.map((city) => (
              <option key={city.id} value={city.id}>
                {city.name}
              </option>
            ))}
            {country.cities.length > 1 && (
              <option value={country.code}>Anywhere in {country.name}</option>
            )}
          </optgroup>
        ))}
      </select>
    </span>
  );
}

function nameOf(countries: Country[], value: string): string | null {
  for (const country of countries) {
    if (country.code === value) return `All of ${country.name}`;
    const city = country.cities.find((c) => c.id === value);
    if (city) return city.name;
  }
  return null;
}
