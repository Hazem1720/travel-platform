import type { Metadata } from "next";

import { ComingSoon } from "@/components/common/coming-soon";

// Rendering: Dynamic SSR (session).
export const metadata: Metadata = { title: "My airline" };

export default function MyAirlinePage() {
  return <ComingSoon title="My airline" requirements="FLT-01, FLT-09" />;
}
