import type { Metadata } from "next";

import { ComingSoon } from "@/components/common/coming-soon";

// Rendering: Dynamic SSR (session).
export const metadata: Metadata = { title: "Reports" };

export default function ReportsPage() {
  return <ComingSoon title="Reports" requirements="GEN-10" />;
}
