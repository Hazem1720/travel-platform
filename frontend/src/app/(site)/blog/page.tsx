import type { Metadata } from "next";

import { ComingSoon } from "@/components/common/coming-soon";

// Rendering: Dynamic SSR: list and search depend on the URL (?q=, ?tag=, ?page=).
export const metadata: Metadata = { title: "Travel blog" };

export default function TravelBlogPage() {
  return (
    <ComingSoon title="Travel blog" requirements="BLG-02, BLG-08, BLG-09" />
  );
}
