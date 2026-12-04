import type { Metadata } from "next";

import { ComingSoon } from "@/components/common/coming-soon";

// Rendering: ISR: the post is static and regenerated every 5 minutes; likes and comments are Client Components.
export const metadata: Metadata = { title: "Blog post" };

// ISR: generated on the first visit, then served from the cache and
// regenerated in the background at most every 5 minutes. Nothing is
// prerendered at build time, so `next build` never needs the backend.
// Fetch with publicApi (no cookies) so the page can be cached.
export const revalidate = 300;
export function generateStaticParams() {
  return [];
}

export default function BlogPostPage() {
  return <ComingSoon title="Blog post" requirements="BLG-02, BLG-05, BLG-06" />;
}
