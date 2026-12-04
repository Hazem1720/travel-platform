import type { Metadata } from "next";

import { ComingSoon } from "@/components/common/coming-soon";

// Rendering: Dynamic SSR (session).
export const metadata: Metadata = { title: "All bookings" };

export default function AllBookingsPage() {
  return <ComingSoon title="All bookings" requirements="ACC-17" />;
}
