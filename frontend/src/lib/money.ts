// Money display helpers. The backend sends two kinds of amounts:
// - booking prices, payments and refunds: integer cents of the single
//   platform currency USD (PAY-04), so 20000 means $200.00;
// - itinerary budget amounts: plain amounts in any supported currency
//   (ITN-18), so 90 EUR is 90.
// Use formatCents for the first kind and formatAmount for the second.

/** The single platform currency of every price, payment and refund (PAY-04). */
export const PLATFORM_CURRENCY = "USD";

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
 * Booking prices, payments and refunds (integer USD cents, PAY-04).
 * formatCents(123450) gives "$1,234.50".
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
