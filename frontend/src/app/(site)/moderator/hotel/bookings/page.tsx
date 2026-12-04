import type { Metadata } from "next";

import { ComingSoon } from "@/components/common/coming-soon";

// Rendering: Dynamic SSR (session).
export const metadata: Metadata = { title: "Reservations" };

export default function ReservationsPage() {
  return <ComingSoon title="Reservations" requirements="ACC-11" />;
}
