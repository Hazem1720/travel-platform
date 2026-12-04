import type { Metadata } from "next";

import { ComingSoon } from "@/components/common/coming-soon";

// Rendering: Dynamic SSR (session).
export const metadata: Metadata = { title: "My bookings" };

export default function MyBookingsPage() {
  return <ComingSoon title="My bookings" requirements="FLT-25, HTL-20" />;
}
