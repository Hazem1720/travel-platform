import type { Metadata } from "next";

import { ComingSoon } from "@/components/common/coming-soon";

// Rendering: Dynamic SSR (session).
export const metadata: Metadata = { title: "My itineraries" };

export default function MyItinerariesPage() {
  return <ComingSoon title="My itineraries" requirements="ITN-01, ITN-03" />;
}
