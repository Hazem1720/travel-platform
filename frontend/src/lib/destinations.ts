// The eight destinations of the official course dataset
// (backend/seed-data/airports.csv and attractions.csv), with the landmark
// drawn on each island. Used by the homepage art and the flight search.

export type Climate = "green" | "sand";

export type Destination = {
  code: string;
  city: string;
  country: string;
  timeZone: string;
  sight: string;
  climate: Climate;
};

export const DESTINATIONS: Destination[] = [
  {
    code: "CAI",
    city: "Cairo",
    country: "Egypt",
    timeZone: "Africa/Cairo",
    sight: "Giza Pyramids and Sphinx",
    climate: "sand",
  },
  {
    code: "DXB",
    city: "Dubai",
    country: "United Arab Emirates",
    timeZone: "Asia/Dubai",
    sight: "Burj Khalifa Observation Deck",
    climate: "sand",
  },
  {
    code: "LHR",
    city: "London",
    country: "United Kingdom",
    timeZone: "Europe/London",
    sight: "British Museum",
    climate: "green",
  },
  {
    code: "JFK",
    city: "New York",
    country: "United States",
    timeZone: "America/New_York",
    sight: "Central Park",
    climate: "green",
  },
  {
    code: "CDG",
    city: "Paris",
    country: "France",
    timeZone: "Europe/Paris",
    sight: "Louvre Museum",
    climate: "green",
  },
  {
    code: "HND",
    city: "Tokyo",
    country: "Japan",
    timeZone: "Asia/Tokyo",
    sight: "Senso-ji Temple",
    climate: "green",
  },
  {
    code: "RUH",
    city: "Riyadh",
    country: "Saudi Arabia",
    timeZone: "Asia/Riyadh",
    sight: "Kingdom Centre Tower (Sky Bridge)",
    climate: "sand",
  },
  {
    code: "FRA",
    city: "Frankfurt",
    country: "Germany",
    timeZone: "Europe/Berlin",
    sight: "Römerberg",
    climate: "green",
  },
];

// Places in the reference data that are not homepage destinations (no
// postcard, no landmark art): Luxor is added for the evaluation Seed List
// (backend/seed-data/additions). Only for looking up codes and time zones.
const OTHER_PLACES: Destination[] = [
  {
    code: "LXR",
    city: "Luxor",
    country: "Egypt",
    timeZone: "Africa/Cairo",
    sight: "",
    climate: "sand",
  },
];

const ALL_PLACES = [...DESTINATIONS, ...OTHER_PLACES];

export function destination(code: string): Destination | undefined {
  return ALL_PLACES.find((d) => d.code === code.toUpperCase());
}

/** The destination for a reference-data city id ("cairo", "new_york"). */
export function destinationByCity(cityId: string): Destination | undefined {
  const id = cityId.trim().toLowerCase();
  return ALL_PLACES.find(
    (d) => d.city.toLowerCase().replace(/\s+/g, "_") === id,
  );
}

/** "14:05" in the airport's own time zone. */
export function localClock(timeZone: string, at: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(at);
}

function gables(xs: number[], w: number): string {
  return xs
    .map((x) => {
      const s = w / 7;
      const m = x + w / 2;
      return `M${x} 92 V56 H${x + s} V50 H${x + 2 * s} V44 H${x + 3 * s} V38 H${m + s / 2} V44 H${x + 5 * s} V50 H${x + 6 * s} V56 H${x + w} V92 Z`;
    })
    .join(" ");
}

function gableDetail(xs: number[], w: number): string {
  return xs
    .map(
      (x) =>
        `M${x + 5} 64 h6 M${x + w - 11} 64 h6 M${x + 5} 76 h6 M${x + w - 11} 76 h6 M${x + w / 2} 50 v6 M${x} 60 H${x + w}`,
    )
    .join(" ");
}

export type Landmark = {
  name: string;
  /** Closed silhouette in a 100 x 100 box, ground at y = 92. */
  silhouette: string;
  /** Interior detail lines. */
  detail: string;
  fillRule: "nonzero" | "evenodd";
};

/** Hand-drawn landmark silhouettes, one per destination. */
export const LANDMARKS: Record<string, Landmark> = {
  CAI: {
    name: "Pyramids of Giza",
    silhouette:
      "M6 92 L34 46 L62 92 Z M46 92 L68 58 L90 92 Z M74 92 L85 76 L96 92 Z",
    detail: "M34 46 L40 92 M68 58 L71 92 M85 76 L86 92",
    fillRule: "nonzero",
  },
  DXB: {
    name: "Burj Khalifa",
    silhouette:
      "M34 92 L39 74 L43 74 L45 54 L47 54 L49 24 L50 4 L51 24 L53 54 L55 54 L57 74 L61 74 L66 92 Z",
    detail: "M50 28 V88 M44 82 H56 M46 64 H54 M48 44 H52",
    fillRule: "nonzero",
  },
  LHR: {
    name: "Big Ben",
    silhouette: "M39 92 V40 L43 36 V28 L50 12 L57 28 V36 L61 40 V92 Z",
    detail:
      "M43 47 a7 7 0 1 0 14 0 a7 7 0 1 0 -14 0 M50 47 V42.5 M50 47 H53.5 M39 60 H61 M45 60 V92 M55 60 V92 M43 32 H57",
    fillRule: "nonzero",
  },
  JFK: {
    name: "Midtown skyline",
    silhouette:
      "M38 92 V48 H42 V38 H46 V28 H49 V10 H51 V28 H54 V38 H58 V48 H62 V92 Z M12 92 V64 H30 V92 Z M68 92 V56 H88 V92 Z M30 92 V74 H38 V92 Z",
    detail:
      "M44 56 V88 M50 52 V88 M56 56 V88 M17 70 V88 M25 70 V88 M74 62 V88 M82 62 V88",
    fillRule: "nonzero",
  },
  CDG: {
    name: "Eiffel Tower",
    silhouette:
      "M28 92 Q41 70 45 42 L48 16 L50 4 L52 16 L55 42 Q59 70 72 92 L61 92 Q50 72 39 92 Z",
    detail: "M36 68 H64 M43 44 H57 M47.5 24 H52.5 M40 68 L46 44 M60 68 L54 44",
    fillRule: "nonzero",
  },
  HND: {
    name: "Senso-ji gate",
    silhouette:
      "M14 28 Q50 18 86 28 L86 35 Q50 27 14 35 Z M22 44 H78 V50 H22 Z M29 35 H36 V92 H29 Z M64 35 H71 V92 H64 Z",
    detail: "M50 35 V44",
    fillRule: "nonzero",
  },
  RUH: {
    name: "Kingdom Centre",
    silhouette:
      "M37 92 L41 32 Q50 2 59 32 L63 92 Z M45 30 Q50 16 55 30 L54 42 L46 42 Z",
    detail: "M44.5 42 H55.5 M42 56 H58 M41 72 H59",
    fillRule: "evenodd",
  },
  FRA: {
    name: "Römerberg",
    silhouette: gables([8, 36, 64], 28),
    detail: gableDetail([8, 36, 64], 28),
    fillRule: "nonzero",
  },
};
