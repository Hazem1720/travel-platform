import type { Metadata } from "next";

import { ComingSoon } from "@/components/common/coming-soon";

// Rendering: Dynamic SSR: results depend on the search in the URL.
export const metadata: Metadata = { title: "Search hotels" };

export default function SearchHotelsPage() {
  return <ComingSoon title="Search hotels" requirements="HTL-11, HTL-12" />;
}
