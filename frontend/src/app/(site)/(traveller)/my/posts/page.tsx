import type { Metadata } from "next";

import { ComingSoon } from "@/components/common/coming-soon";

// Rendering: Dynamic SSR + Client Components (editor).
export const metadata: Metadata = { title: "My posts" };

export default function MyPostsPage() {
  return <ComingSoon title="My posts" requirements="BLG-01, BLG-03, BLG-04" />;
}
