import type { Metadata } from "next";

import { ComingSoon } from "@/components/common/coming-soon";

// Rendering: Dynamic SSR (session).
export const metadata: Metadata = { title: "Flights" };

export default function FlightsPage() {
  return <ComingSoon title="Flights" requirements="FLT-03, FLT-04" />;
}
