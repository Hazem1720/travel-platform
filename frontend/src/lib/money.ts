// Money display helpers. The backend sends two kinds of amounts:
// - booking prices, payments and refunds: integer cents (the currency's
//   smallest unit) of the single platform currency (PAY-04), so 20000 means
//   $200.00 when it is USD and EGP 200.00 when it is EGP;
// - itinerary budget amounts: plain amounts in any supported currency
//   (ITN-18), so 90 EUR is 90.
// Use formatCents for the first kind and formatAmount for the second.

/**
 * The single platform currency of every price, payment and refund (PAY-04).
 * Must match the backend's PLATFORM_CURRENCY: set
 * NEXT_PUBLIC_PLATFORM_CURRENCY in .env.local to the same code (USD unless
 * set). Read at build time, so restart the dev server after changing it.
 */
export const PLATFORM_CURRENCY = (
  process.env.NEXT_PUBLIC_PLATFORM_CURRENCY || "USD"
).toUpperCase();

const CURRENCY_NAMES: Record<string, string> = {
  USD: "US dollars",
  EGP: "Egyptian pounds",
  EUR: "euros",
  GBP: "British pounds",
  AED: "UAE dirhams",
  SAR: "Saudi riyals",
  JPY: "Japanese yen",
};

/** "US dollars", "Egyptian pounds": for sentences about prices. */
export const PLATFORM_CURRENCY_NAME =
  CURRENCY_NAMES[PLATFORM_CURRENCY] ?? PLATFORM_CURRENCY;

/** "$" for USD, "EGP" for EGP: for field labels such as "Price ($)". */
export const PLATFORM_CURRENCY_SYMBOL =
  new Intl.NumberFormat("en", {
    style: "currency",
    currency: PLATFORM_CURRENCY,
  })
    .formatToParts(0)
    .find((p) => p.type === "currency")?.value ?? PLATFORM_CURRENCY;

// Creating an Intl.NumberFormat is slow, so keep one per currency.
const formatters = new Map<string, Intl.NumberFormat>();

function formatterFor(currency: string): Intl.NumberFormat {
  let formatter = formatters.get(currency);
  if (!formatter) {
    formatter = new Intl.NumberFormat("en", { style: "currency", currency });
    formatters.set(currency, formatter);
  }
  return formatter;
}

/**
 * Booking prices, payments and refunds (integer cents of the platform
 * currency, PAY-04). formatCents(123450) gives "$1,234.50" in USD.
 */
export function formatCents(cents: number): string {
  return formatterFor(PLATFORM_CURRENCY).format(cents / 100);
}

/**
 * Itinerary budget amounts (plain amount in a supported currency, ITN-18).
 * formatAmount(98.8, "USD") gives "$98.80".
 */
export function formatAmount(amount: number, currency: string): string {
  return formatterFor(currency).format(amount);
}
