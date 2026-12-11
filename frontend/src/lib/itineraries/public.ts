// Shapes of the public itinerary endpoints (ITN-21). Swagger documents them
// with examples only, so the generated types say `unknown`; these follow
// backend/src/itineraries/public-itineraries.controller.ts.
import { destinationByCity } from "@/lib/destinations";
import { localDate } from "@/lib/flights/format";
import { formatAmount } from "@/lib/money";

/** Amounts per currency, as entered (ITN-18): { EGP: 400, USD: 30 }. */
export type CurrencyTotals = Record<string, number>;

export type BudgetCategory =
  | "food"
  | "accommodation"
  | "in_city_transport"
  | "activities"
  | "intercity_transport";

export const CATEGORY_LABELS: Record<BudgetCategory, string> = {
  food: "Food",
  accommodation: "Stay",
  in_city_transport: "Getting around",
  activities: "Activities",
  intercity_transport: "Between cities",
};

export type PublicTripSummary = {
  _id: string;
  title: string;
  countries: string[];
  startDate: string;
  dayCount: number;
  cities: string[];
  author: { id: string; name: string };
  updatedAt: string;
};

export type PublicTripPage = {
  data: PublicTripSummary[];
  meta: { page: number; limit: number; total: number; totalPages: number };
};

export type Activity = {
  _id: string;
  name: string;
  description: string;
  time: string | null;
  cost: { amount: number; currency: string } | null;
  images: string[];
};

export type BudgetEntry = {
  _id: string;
  category: BudgetCategory;
  amount: number;
  currency: string;
  note: string;
};

export type Day = {
  _id: string;
  number: number;
  date: string;
  cityId: string;
  notes: string;
  activities: Activity[];
  budgets: BudgetEntry[];
};

export type TransportCost = {
  _id: string;
  mode: string;
  fromCityId: string;
  toCityId: string;
  amount: number;
  currency: string;
  dayId: string;
};

export type CityGroup = {
  cityId: string;
  fromDay: number;
  toDay: number;
  dayCount: number;
  budgetSubtotal: CurrencyTotals;
};

export type PublicTrip = {
  _id: string;
  title: string;
  countries: string[];
  startDate: string;
  ownerId: string;
  clonedFrom: {
    itineraryId: string;
    authorId: string;
    authorName: string;
  } | null;
  days: Day[];
  transportCosts: TransportCost[];
  cityGroups: CityGroup[];
  author: { id: string; name: string };
  budget: {
    total: CurrencyTotals;
    byCategory: Record<BudgetCategory, CurrencyTotals>;
    byDay: { dayId: string; number: number; total: CurrencyTotals }[];
  };
  updatedAt: string;
};

/**
 * "EG · AE": a trip's code, from the countries chosen when it was made
 * (GEN-17, F42). The same on every card and header, before and after days
 * are added; the cities are written out in the card's line.
 */
export function tripCode(countries: string[]): string {
  return countries.slice(0, 4).join(" · ") + (countries.length > 4 ? " …" : "");
}

/** "Cairo" for a city id, falling back to the id itself. */
export function cityName(cityId: string): string {
  return (
    destinationByCity(cityId)?.city ??
    cityId.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase())
  );
}

/** "EGP 400 + $30" for a multi-currency total; "Nothing yet" when empty. */
export function totalsText(totals: CurrencyTotals): string {
  const parts = Object.entries(totals)
    .filter(([, n]) => n > 0)
    .map(([currency, n]) => formatAmount(n, currency));
  return parts.length ? parts.join(" + ") : "Nothing yet";
}

/** "Tue 1 Dec 2026": a trip's calendar date, as every travel date (GEN-17). */
export function tripDate(iso: string): string {
  return localDate(iso.slice(0, 10));
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0] ?? "")
    .join("")
    .toUpperCase();
}
