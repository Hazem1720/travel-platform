// Values for editing my own itineraries (ITN-01 to ITN-18).
import type { BudgetCategory } from "./public";

/** The supported currencies (backend common/constants/currencies.ts). */
export const CURRENCIES = [
  "AED",
  "EGP",
  "EUR",
  "GBP",
  "JPY",
  "SAR",
  "USD",
] as const;

export type Currency = (typeof CURRENCIES)[number];

/** ITN-16: how a traveller gets from one city to the next. */
export const TRANSPORT_MODES = [
  { value: "flight", label: "Flight" },
  { value: "train", label: "Train" },
  { value: "bus", label: "Bus" },
  { value: "car", label: "Car" },
  { value: "ferry", label: "Ferry" },
] as const;

/** Day budget categories (intercity transport has its own entries). */
export type DayCategory = Exclude<BudgetCategory, "intercity_transport">;

export const DAY_CATEGORIES: DayCategory[] = [
  "food",
  "accommodation",
  "in_city_transport",
  "activities",
];

/** GET /itineraries/:id/budget-summary (ITN-14, ITN-18). */
export type BudgetSummary = {
  currency: string;
  rateDate: string;
  ratesAreOld: boolean;
  total: number;
  byCategory: Record<BudgetCategory, number>;
  byDay: { dayId: string; number: number; total: number }[];
  cityGroups: {
    cityId: string;
    fromDay: number;
    toDay: number;
    dayCount: number;
    budgetSubtotal: number;
  }[];
};

/** "2026-12-01" from an ISO date, for date inputs. */
export function dateInput(iso: string): string {
  return iso.slice(0, 10);
}
