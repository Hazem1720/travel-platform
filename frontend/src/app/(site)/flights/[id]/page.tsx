import type { Metadata } from "next";

import { ComingSoon } from "@/components/common/coming-soon";

// Rendering: Dynamic SSR: seats remaining change every minute.
export const metadata: Metadata = { title: "Flight details" };

export default function FlightDetailsPage() {
  return <ComingSoon title="Flight details" requirements="FLT-17" />;
}
