import type { Metadata } from "next";

import { ComingSoon } from "@/components/common/coming-soon";

// Rendering: Static.
export const metadata: Metadata = { title: "Terms and privacy" };

export default function TermsAndPrivacyPage() {
  return <ComingSoon title="Terms and privacy" requirements="ACC-01" />;
}
