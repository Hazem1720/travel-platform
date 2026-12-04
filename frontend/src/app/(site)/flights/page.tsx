import type { Metadata } from "next";

import { ComingSoon } from "@/components/common/coming-soon";

// Rendering: Dynamic SSR: results depend on the search in the URL (?from=CAI&to=DXB&date=...).
export const metadata: Metadata = { title: "Search flights" };

export default function SearchFlightsPage() {
  return (
    <ComingSoon title="Search flights" requirements="FLT-11, FLT-12, FLT-15" />
  );
}
