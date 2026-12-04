import type { Metadata } from "next";
import { Suspense } from "react";

import { RefreshSession } from "./refresh-session";

export const metadata: Metadata = { title: "Signing you in" };

// Reached when a protected page finds no valid access token. The refresh
// cookie is only sent to /api/auth, so the renewal has to happen here in the
// browser; then we go back to the page, or to the login page.
export default function RefreshPage() {
  return (
    <Suspense>
      <RefreshSession />
    </Suspense>
  );
}
