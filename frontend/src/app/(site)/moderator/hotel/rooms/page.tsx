import type { Metadata } from "next";

import { ComingSoon } from "@/components/common/coming-soon";

// Rendering: Dynamic SSR (session).
export const metadata: Metadata = { title: "Rooms" };

export default function RoomsPage() {
  return <ComingSoon title="Rooms" requirements="HTL-03, HTL-04" />;
}
