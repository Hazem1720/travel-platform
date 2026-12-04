import type { Metadata } from "next";

import { ComingSoon } from "@/components/common/coming-soon";

// Rendering: Dynamic SSR (session).
export const metadata: Metadata = { title: "My hotel" };

export default function MyHotelPage() {
  return <ComingSoon title="My hotel" requirements="HTL-01, HTL-09, HTL-10" />;
}
