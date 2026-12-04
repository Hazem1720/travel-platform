import type { Metadata } from "next";

import { ComingSoon } from "@/components/common/coming-soon";

// Rendering: Dynamic SSR: search depends on the URL.
export const metadata: Metadata = { title: "Public itineraries" };

export default function PublicItinerariesPage() {
  return <ComingSoon title="Public itineraries" requirements="ITN-21" />;
}
