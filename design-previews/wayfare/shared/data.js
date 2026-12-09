// Shared sample data for the three Wayfare design previews.
// Airports, cities and attractions come from backend/seed-data (the official
// course dataset). Flights, carriers and prices are SAMPLE data, generated
// from real distances and time zones so every route looks plausible.

export const AIRPORTS = [
  { code: "CAI", city: "Cairo", country: "Egypt", tz: "Africa/Cairo", lat: 30.12, lon: 31.41, sight: "Giza Pyramids and Sphinx", currency: "EGP" },
  { code: "DXB", city: "Dubai", country: "United Arab Emirates", tz: "Asia/Dubai", lat: 25.25, lon: 55.36, sight: "Burj Khalifa Observation Deck", currency: "AED" },
  { code: "LHR", city: "London", country: "United Kingdom", tz: "Europe/London", lat: 51.47, lon: -0.45, sight: "British Museum", currency: "GBP" },
  { code: "JFK", city: "New York", country: "United States", tz: "America/New_York", lat: 40.64, lon: -73.78, sight: "Central Park", currency: "USD" },
  { code: "CDG", city: "Paris", country: "France", tz: "Europe/Paris", lat: 49.01, lon: 2.55, sight: "Louvre Museum", currency: "EUR" },
  { code: "HND", city: "Tokyo", country: "Japan", tz: "Asia/Tokyo", lat: 35.55, lon: 139.78, sight: "Senso-ji Temple", currency: "JPY" },
  { code: "RUH", city: "Riyadh", country: "Saudi Arabia", tz: "Asia/Riyadh", lat: 24.96, lon: 46.7, sight: "Kingdom Centre Tower (Sky Bridge)", currency: "SAR" },
  { code: "FRA", city: "Frankfurt", country: "Germany", tz: "Europe/Berlin", lat: 50.04, lon: 8.56, sight: "Römerberg", currency: "EUR" },
];

export const byCode = (c) => AIRPORTS.find((a) => a.code === c);

const CARRIERS = [
  { name: "Lumen Air", code: "LM" },
  { name: "Kestrel", code: "KS" },
  { name: "Sable Airways", code: "SB" },
  { name: "Northwind", code: "NW" },
  { name: "Saffron Air", code: "SF" },
];

// Offset in minutes from UTC for a time zone on a given date.
export function tzOffset(tz, date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
  }).formatToParts(date);
  const v = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  const asUTC = Date.UTC(+v.year, +v.month - 1, +v.day, +v.hour % 24, +v.minute);
  return Math.round((asUTC - date.getTime()) / 60000);
}

export function distanceKm(a, b) {
  const r = Math.PI / 180;
  const dLat = (b.lat - a.lat) * r, dLon = (b.lon - a.lon) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

const legMinutes = (a, b) => Math.round((distanceKm(a, b) / 820) * 60 + 35);

function seeded(seed) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

export const fmtTime = (mins) => {
  const m = ((mins % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
};
export const fmtDur = (m) => `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, "0")}m`;

// Sample flights for a route. Times are minutes after local midnight at each airport.
export function searchFlights(fromCode, toCode, dateStr = "2026-12-18", cabin = "Economy") {
  const from = byCode(fromCode), to = byCode(toCode);
  if (!from || !to || from === to) return [];
  const date = new Date(`${dateStr}T12:00:00Z`);
  const diff = tzOffset(to.tz, date) - tzOffset(from.tz, date);
  const rand = seeded(fromCode.charCodeAt(0) * 97 + toCode.charCodeAt(1) * 31 + toCode.charCodeAt(2));
  const direct = legMinutes(from, to);
  const cabinMult = { Economy: 1, "Premium economy": 1.6, Business: 3.4, First: 5.2 }[cabin] ?? 1;
  const base = 70 + distanceKm(from, to) * 0.072;
  const hubs = AIRPORTS.filter((h) => h !== from && h !== to)
    .map((h) => ({ h, total: legMinutes(from, h) + legMinutes(h, to) }))
    .sort((x, y) => x.total - y.total)
    .slice(0, 3);
  const departures = [155, 445, 550, 785, 990, 1360];
  return departures.map((dep, i) => {
    const carrier = CARRIERS[i % CARRIERS.length];
    const nonstop = i % 3 !== 2 && !(i === 5);
    const hub = nonstop ? null : hubs[i % hubs.length];
    const layover = nonstop ? 0 : 70 + Math.round(rand() * 80);
    const duration = nonstop ? direct + [0, 10, 0, 20, 5, 0][i] + Math.round(rand() * 6) : hub.total + layover;
    const arrLocal = dep + duration + diff;
    const price = Math.round((base * (nonstop ? 1.15 : 0.82) * (0.88 + rand() * 0.34)) * cabinMult);
    return {
      id: `${carrier.code}${100 + Math.round(rand() * 800)}`,
      carrier: carrier.name,
      flightNo: `${carrier.code} ${100 + Math.round(rand() * 800)}`,
      from: from.code, to: to.code,
      dep, arr: arrLocal,
      dayShift: Math.floor(arrLocal / 1440),
      duration,
      stops: nonstop ? 0 : 1,
      via: hub ? hub.h.code : null,
      layover,
      price,
      cabin,
      seatsLeft: 2 + Math.round(rand() * 7),
    };
  });
}

export function tagFlights(list) {
  if (!list.length) return list;
  const cheapest = Math.min(...list.map((f) => f.price));
  const fastest = Math.min(...list.map((f) => f.duration));
  const c = list.find((f) => f.price === cheapest), q = list.find((f) => f.duration === fastest);
  return list.map((f) => ({ ...f, cheapest: f === c, fastest: f === q }));
}

export function sortFlights(list, mode) {
  const l = [...list];
  if (mode === "cheapest") return l.sort((a, b) => a.price - b.price);
  if (mode === "fastest") return l.sort((a, b) => a.duration - b.duration);
  if (mode === "earliest") return l.sort((a, b) => a.dep - b.dep);
  // best: blend of price and duration
  const minP = Math.min(...l.map((f) => f.price)), minD = Math.min(...l.map((f) => f.duration));
  return l.sort((a, b) => a.price / minP + a.duration / minD - (b.price / minP + b.duration / minD));
}

export function localTime(tz, d = new Date()) {
  return new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(d);
}
export function localHour(tz, d = new Date()) {
  return +new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "numeric", hourCycle: "h23" }).format(d);
}

export const money = (n, cur = "USD") =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: cur, maximumFractionDigits: 0 }).format(n);

export const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
