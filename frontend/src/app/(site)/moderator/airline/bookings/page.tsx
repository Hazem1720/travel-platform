import type { Metadata } from "next";

import { ComingSoon } from "@/components/common/coming-soon";

// Rendering: Dynamic SSR (session).
export const metadata: Metadata = { title: "Bookings" };

export default function BookingsPage() {
  return <ComingSoon title="Bookings" requirements="ACC-11" />;
}
