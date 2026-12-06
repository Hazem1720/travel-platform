// Display helpers for flights. Times come from the backend already in each
// airport's local time ("2026-12-02T14:30"), so they are shown as they are,
// never converted to the visitor's time zone (FLT-11, FLT-17).

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** "2026-12-02T14:30" -> "14:30" */
export function localTime(local: string): string {
  return local.slice(11, 16);
}

/** "2026-12-02" or "2026-12-02T14:30" -> "Wed 2 Dec 2026" */
export function localDate(local: string): string {
  const [y, m, d] = local.slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return local;
  // The weekday of a calendar date does not depend on any time zone.
  const weekday = WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return `${weekday} ${d} ${MONTHS[m - 1]} ${y}`;
}

/** 135 -> "2h 15m" */
export function duration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (!h) return `${m}m`;
  return m ? `${h}h ${m}m` : `${h}h`;
}

/** Days between the local departure and arrival dates: "+1" for next day. */
export function dayShift(departureLocal: string, arrivalLocal: string): string {
  const a = Date.parse(departureLocal.slice(0, 10));
  const b = Date.parse(arrivalLocal.slice(0, 10));
  const days = Math.round((b - a) / 86_400_000);
  if (!days) return "";
  return days > 0 ? `+${days}` : String(days);
}

const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

/**
 * USD cents -> "$1,234.50" (PAY-04: one platform currency).
 * TODO: switch to Moharm's <Price> / formatCents (lib/money.ts) once merged.
 */
export function money(cents: number): string {
  return usd.format(cents / 100);
}

export function passengerSummary(p: {
  adults: number;
  children: number;
  infants: number;
}): string {
  const parts = [
    `${p.adults} adult${p.adults === 1 ? "" : "s"}`,
    p.children ? `${p.children} child${p.children === 1 ? "" : "ren"}` : "",
    p.infants ? `${p.infants} infant${p.infants === 1 ? "" : "s"}` : "",
  ];
  return parts.filter(Boolean).join(", ");
}
