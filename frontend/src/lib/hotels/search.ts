// Reads the hotel search from the URL (/hotels?where=cairo&checkIn=...) and
// turns it into the backend's query (GET /api/hotels/search) and back into
// links. Like the flight search, the URL is the single source of truth: every
// search, filter, sort and page is a shareable link and works without
// JavaScript.

import { localDate } from "@/lib/flights/format";
//
// `where` is one field for "city or country" (HTL-11): a city id from the
// reference data is lower case ("cairo", "new_york"), a country is its ISO
// code in upper case ("EG").

export const HOTEL_SORTS = [
  { value: "price:asc", label: "Price: lowest first" },
  { value: "price:desc", label: "Price: highest first" },
  { value: "rating:desc", label: "Rating: highest first" },
  { value: "rating:asc", label: "Rating: lowest first" },
] as const;

export const RATINGS = [
  { value: "", label: "Any rating" },
  { value: "3", label: "3+ stars from guests" },
  { value: "4", label: "4+ stars from guests" },
  { value: "4.5", label: "4.5+ stars from guests" },
] as const;

type RawParams = Record<string, string | string[] | undefined>;

export type HotelSearch = {
  where: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  rooms: number;
  /** Price per night filter in dollars, as typed ("" = no limit). */
  minPrice: string;
  maxPrice: string;
  minRating: string;
  sort: string;
  page: number;
};

function one(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
}

function atLeastOne(value: string, fallback: number): number {
  const n = Number(value);
  return value !== "" && Number.isInteger(n) && n >= 1 ? n : fallback;
}

export function parseHotelSearch(params: RawParams): HotelSearch {
  const sort = one(params.sort);
  const rating = one(params.minRating);
  return {
    where: one(params.where),
    checkIn: one(params.checkIn),
    checkOut: one(params.checkOut),
    guests: atLeastOne(one(params.guests), 2),
    rooms: atLeastOne(one(params.rooms), 1),
    minPrice: one(params.minPrice),
    maxPrice: one(params.maxPrice),
    minRating: RATINGS.some((r) => r.value === rating) ? rating : "",
    sort: HOTEL_SORTS.some((s) => s.value === sort) ? sort : "price:asc",
    page: atLeastOne(one(params.page), 1),
  };
}

/** A country code ("EG") rather than a city id ("cairo"). */
export function isCountry(where: string): boolean {
  return /^[A-Z]{2}$/.test(where);
}

/** True once the place and both dates are filled in (HTL-11). */
export function isComplete(search: HotelSearch): boolean {
  return Boolean(search.where && search.checkIn && search.checkOut);
}

/** Nights between two YYYY-MM-DD dates (0 when unknown or not after). */
export function nightsBetween(checkIn: string, checkOut: string): number {
  const a = Date.parse(`${checkIn}T00:00:00Z`);
  const b = Date.parse(`${checkOut}T00:00:00Z`);
  if (Number.isNaN(a) || Number.isNaN(b) || b <= a) return 0;
  return Math.round((b - a) / 86_400_000);
}

/** YYYY-MM-DD plus some days. */
export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/**
 * "Sun 20 Dec 2026" for a YYYY-MM-DD date: the one travel-date format of
 * the site (GEN-17), the same as flights' localDate.
 */
export function stayDate(date: string): string {
  return localDate(date);
}

/** "Double · Room 11": a room as travellers see it everywhere (GEN-17, F15). */
export function roomLabel(room: { type: string; name: string }): string {
  return `${room.type} · Room ${room.name}`;
}

export function plural(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? "" : "s"}`;
}

/** Dollars typed by the user to USD cents for the API, or undefined. */
function cents(dollars: string): number | undefined {
  if (dollars === "") return undefined;
  const n = Number(dollars);
  return Number.isFinite(n) ? Math.round(n * 100) : undefined;
}

/** Client-side checks before calling the API, so the error reads well. */
export function searchError(search: HotelSearch, today: string): string | null {
  if (search.checkIn < today) return "Check-in cannot be in the past.";
  if (search.checkOut <= search.checkIn) {
    return "Check-out must be after check-in.";
  }
  if (search.rooms > search.guests) {
    return "Each room needs at least one guest.";
  }
  const min = cents(search.minPrice);
  const max = cents(search.maxPrice);
  if (search.minPrice !== "" && (min === undefined || min < 0)) {
    return "The minimum price must be a positive number.";
  }
  if (search.maxPrice !== "" && (max === undefined || max < 0)) {
    return "The maximum price must be a positive number.";
  }
  if (min !== undefined && max !== undefined && min > max) {
    return "The minimum price cannot be higher than the maximum price.";
  }
  return null;
}

/** The query for GET /api/hotels/search. */
export function toApiQuery(search: HotelSearch) {
  return {
    city: isCountry(search.where) ? undefined : search.where.toLowerCase(),
    country: isCountry(search.where) ? search.where : undefined,
    checkIn: search.checkIn,
    checkOut: search.checkOut,
    guests: search.guests,
    rooms: search.rooms,
    minPrice: cents(search.minPrice),
    maxPrice: cents(search.maxPrice),
    minRating: search.minRating ? Number(search.minRating) : undefined,
    sort: search.sort,
    page: search.page,
  };
}

/** /hotels with the current search and some fields changed. */
export function searchHref(
  search: HotelSearch,
  changes: Partial<Record<keyof HotelSearch, string | number>> = {},
): string {
  const merged = { ...search, ...changes };
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(merged)) {
    const text = String(value);
    if (text === "" || (key === "page" && text === "1")) continue;
    query.set(key, text);
  }
  return `/hotels?${query.toString()}`;
}

/** The stay carried from the results to a hotel's page. */
export function stayParams(
  search: Pick<HotelSearch, "checkIn" | "checkOut" | "guests" | "rooms">,
): URLSearchParams {
  const query = new URLSearchParams();
  if (search.checkIn) query.set("checkIn", search.checkIn);
  if (search.checkOut) query.set("checkOut", search.checkOut);
  query.set("guests", String(search.guests));
  query.set("rooms", String(search.rooms));
  return query;
}

/**
 * HTL-12: the free rooms that can be part of a stay for these guests, the
 * same rule as the backend's qualifyingRooms() behind the search results'
 * "from" price (backend/src/hotel-bookings/hotel-search.service.ts). A room
 * qualifies if it, plus the largest other free rooms up to `rooms` in all,
 * sleeps every guest. Without it the hotel page could quote a single room
 * too small for the group, cheaper than the price on the results card.
 */
export function roomsForGroup<
  R extends { maxOccupancy: number; pricePerNight: number },
>(freeRooms: R[], guests: number, rooms: number): R[] {
  if (freeRooms.length < rooms) return [];
  const bySize = freeRooms
    .map((r, i) => ({ i, occ: r.maxOccupancy }))
    .sort((a, b) => b.occ - a.occ);
  return freeRooms.filter((room, i) => {
    const others = bySize
      .filter((o) => o.i !== i)
      .slice(0, rooms - 1)
      .reduce((sum, o) => sum + o.occ, 0);
    return room.maxOccupancy + others >= guests;
  });
}

/** "wifi" → "Wi-Fi", "free_parking" → "Free parking". */
export function amenityLabel(amenity: string): string {
  const known: Record<string, string> = {
    wifi: "Wi-Fi",
    ac: "Air conditioning",
    spa: "Spa",
    gym: "Gym",
    pool: "Pool",
  };
  const key = amenity.trim().toLowerCase();
  if (known[key]) return known[key];
  const words = key.replace(/[_-]+/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}
