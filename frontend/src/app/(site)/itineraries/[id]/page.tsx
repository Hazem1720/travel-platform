import type { Metadata } from "next";

import { ComingSoon } from "@/components/common/coming-soon";

// Rendering: ISR: public itineraries only; private ones are under /my/itineraries/[id].
export const metadata: Metadata = { title: "Itinerary" };

// ISR: generated on the first visit, then served from the cache and
// regenerated in the background at most every 5 minutes. Nothing is
// prerendered at build time, so `next build` never needs the backend.
// Fetch with publicApi (no cookies) so the page can be cached.
export const revalidate = 300;
export function generateStaticParams() {
  return [];
}

export default function ItineraryPage() {
  return <ComingSoon title="Itinerary" requirements="ITN-20, ITN-22" />;
}
