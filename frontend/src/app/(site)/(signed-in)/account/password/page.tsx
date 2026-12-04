import type { Metadata } from "next";

import { ComingSoon } from "@/components/common/coming-soon";

// Rendering: Dynamic SSR (session). Also where a temporary password must be changed.
export const metadata: Metadata = { title: "Change password" };

export default function ChangePasswordPage() {
  return <ComingSoon title="Change password" requirements="ACC-08, ACC-07a" />;
}
