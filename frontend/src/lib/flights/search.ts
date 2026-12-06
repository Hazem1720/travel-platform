// Reads the flight search from the URL (/flights?from=CAI&to=DXB&date=...)
// and turns it into the backend's query (GET /api/flights/search) and back
// into links. The URL is the single source of truth, so every search,
// filter, sort and page is a shareable link and works without JavaScript.
import type { Schema } from "@/lib/api/types";

export type CabinCategory = Schema<"CabinOptionDto">["category"];

export const CABINS: CabinCategory[] = [
  "Economy",
  "Premium Economy",
  "Business",
  "First",
];

export const SORTS = [
  { value: "price:asc", label: "Price: lowest first" },
  { value: "price:desc", label: "Price: highest first" },
  { value: "duration:asc", label: "Duration: shortest first" },
  { value: "departure:asc", label: "Departure: earliest first" },
  { value: "departure:desc", label: "Departure: latest first" },
] as const;

type RawParams = Record<string, string | string[] | undefined>;

export type FlightSearch = {
  from: string;
  to: string;
  date: string;
  returnDate: string;
  adults: number;
  children: number;
  infants: number;
  cabin: CabinCategory | "";
  /** Price filter in dollars, as typed by the user ("" = no limit). */
  minPrice: string;
  maxPrice: string;
  sort: string;
  page: number;
  returnPage: number;
  /** Round trip: the outbound flight already chosen, and its cabin. */
  out: string;
};

function one(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
}

function count(value: string, fallback: number): number {
  const n = Number(value);
  return value !== "" && Number.isInteger(n) && n >= 0 ? n : fallback;
}

function positive(value: string): number {
  const n = Number(value);
  return Number.isInteger(n) && n >= 1 ? n : 1;
}

export function parseFlightSearch(params: RawParams): FlightSearch {
  const cabin = one(params.cabin);
  return {
    from: one(params.from).toUpperCase(),
    to: one(params.to).toUpperCase(),
    date: one(params.date),
    returnDate: one(params.returnDate),
    adults: count(one(params.adults), 1),
    children: count(one(params.children), 0),
    infants: count(one(params.infants), 0),
    cabin: (CABINS as string[]).includes(cabin) ? (cabin as CabinCategory) : "",
    minPrice: one(params.minPrice),
    maxPrice: one(params.maxPrice),
    sort: one(params.sort) || "price:asc",
    page: positive(one(params.page)),
    returnPage: positive(one(params.returnPage)),
    out: one(params.out),
  };
}

/** True once the three required fields are filled in (FLT-11). */
export function isComplete(search: FlightSearch): boolean {
  return Boolean(search.from && search.to && search.date);
}

/** Dollars typed by the user to USD cents for the API, or undefined. */
function cents(dollars: string): number | undefined {
  if (dollars === "") return undefined;
  const n = Number(dollars);
  return Number.isFinite(n) ? Math.round(n * 100) : undefined;
}

/** The query for GET /api/flights/search. */
export function toApiQuery(search: FlightSearch) {
  return {
    from: search.from,
    to: search.to,
    date: search.date,
    returnDate: search.returnDate || undefined,
    adults: search.adults,
    children: search.children,
    infants: search.infants,
    cabin: search.cabin || undefined,
    minPrice: cents(search.minPrice),
    maxPrice: cents(search.maxPrice),
    sort: search.sort,
    page: search.page,
    returnPage: search.returnPage,
  };
}

/** Client-side check before calling the API (FLT-15: min must not exceed max). */
export function priceRangeError(search: FlightSearch): string | null {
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

/** The passenger counts as URL params, carried to details and booking. */
export function passengerParams(search: FlightSearch): Record<string, string> {
  return {
    adults: String(search.adults),
    children: String(search.children),
    infants: String(search.infants),
  };
}

/** /flights with the current search and some fields changed. */
export function searchHref(
  search: FlightSearch,
  changes: Partial<Record<keyof FlightSearch, string | number>> = {},
): string {
  const merged = { ...search, ...changes };
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(merged)) {
    const text = String(value);
    if (text === "") continue;
    if (key === "page" || key === "returnPage") {
      if (text === "1") continue;
    }
    query.set(key, text);
  }
  return `/flights?${query.toString()}`;
}

/** The booking page for the chosen flight(s) and cabin. */
export function bookHref(
  search: Pick<FlightSearch, "adults" | "children" | "infants">,
  outboundId: string,
  cabin: CabinCategory,
  returnId?: string,
): string {
  const query = new URLSearchParams({
    out: outboundId,
    cabin,
    adults: String(search.adults),
    children: String(search.children),
    infants: String(search.infants),
  });
  if (returnId) query.set("ret", returnId);
  return `/flights/book?${query.toString()}`;
}
