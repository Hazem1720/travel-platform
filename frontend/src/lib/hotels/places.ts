// The places a hotel search can name (HTL-11): every city of the reference
// data, grouped by country, so the form can offer "Cairo" or "All of Egypt".
import "server-only";

import { publicApi } from "@/lib/api/server";
import type { Paginated } from "@/lib/api/types";

export type Place = { id: string; name: string; countryCode: string };
export type Country = { code: string; name: string; cities: Place[] };

type CityRow = { _id: string; name: string; countryCode: string };
type CountryRow = { _id: string; name: string };

// The reference endpoints are documented without a response type, and
// return at most 10 rows per page.
async function allPages<T>(
  path: "/api/reference/cities" | "/api/reference/countries",
): Promise<T[]> {
  const load = async (page: number) => {
    const { data } = await publicApi.GET(path, {
      params: { query: { page, limit: 10 } },
    });
    return data as Paginated<T> | undefined;
  };
  const first = await load(1);
  if (!first) return [];
  const pages = Math.min(first.meta.totalPages, 30);
  const rest = await Promise.all(
    Array.from({ length: pages - 1 }, (_, i) => load(i + 2)),
  );
  return [first, ...rest].flatMap((r) => r?.data ?? []);
}

/** Countries that have at least one city, each with its cities by name. */
export async function loadPlaces(): Promise<Country[]> {
  const [cities, countries] = await Promise.all([
    allPages<CityRow>("/api/reference/cities"),
    allPages<CountryRow>("/api/reference/countries"),
  ]);
  const names = new Map(countries.map((c) => [c._id, c.name]));
  const byCountry = new Map<string, Place[]>();
  for (const city of cities) {
    const list = byCountry.get(city.countryCode) ?? [];
    list.push({ id: city._id, name: city.name, countryCode: city.countryCode });
    byCountry.set(city.countryCode, list);
  }
  return [...byCountry.entries()]
    .map(([code, list]) => ({
      code,
      name: names.get(code) ?? code,
      cities: list.sort((a, b) => a.name.localeCompare(b.name)),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** "Cairo" for a city id, "Egypt" for a country code. */
export function placeName(countries: Country[], where: string): string | null {
  for (const country of countries) {
    if (country.code === where) return country.name;
    const city = country.cities.find((c) => c.id === where.toLowerCase());
    if (city) return city.name;
  }
  return null;
}

/** The country of a city id ("Egypt" for "cairo"); null for a country. */
export function countryOf(countries: Country[], where: string): string | null {
  for (const country of countries) {
    if (country.cities.some((c) => c.id === where.toLowerCase())) {
      return country.name;
    }
  }
  return null;
}
