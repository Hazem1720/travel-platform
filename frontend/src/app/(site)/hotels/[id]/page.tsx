import type { Metadata } from "next";

import { ComingSoon } from "@/components/common/coming-soon";

// Rendering: Dynamic SSR: available rooms depend on the dates in the URL.
export const metadata: Metadata = { title: "Hotel details" };

export default function HotelDetailsPage() {
  return <ComingSoon title="Hotel details" requirements="HTL-02, HTL-15" />;
}
