import type { Metadata } from "next";

import { ComingSoon } from "@/components/common/coming-soon";

// Rendering: Dynamic SSR + Client Components (editor).
export const metadata: Metadata = { title: "Edit itinerary" };

export default function EditItineraryPage() {
  return <ComingSoon title="Edit itinerary" requirements="ITN-05 to ITN-18" />;
}
