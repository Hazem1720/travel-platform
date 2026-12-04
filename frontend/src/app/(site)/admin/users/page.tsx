import type { Metadata } from "next";

import { ComingSoon } from "@/components/common/coming-soon";

// Rendering: Dynamic SSR (session).
export const metadata: Metadata = { title: "Accounts" };

export default function AccountsPage() {
  return (
    <ComingSoon title="Accounts" requirements="ACC-07a, ACC-13 to ACC-16" />
  );
}
