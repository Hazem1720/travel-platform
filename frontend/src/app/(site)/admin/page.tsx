import type { Metadata } from "next";

import { ComingSoon } from "@/components/common/coming-soon";

// Rendering: Dynamic SSR (session).
export const metadata: Metadata = { title: "Admin dashboard" };

export default function AdminDashboardPage() {
  return (
    <ComingSoon
      title="Admin dashboard"
      requirements="ACC-13 to ACC-17, GEN-10"
    />
  );
}
