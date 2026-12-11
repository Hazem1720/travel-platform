"use client";

import { Badge } from "@/components/ui/badge";
import { formatLeft, useSecondsLeft } from "@/lib/payments/countdown";

/**
 * GEN-16: on the bookings list, an unpaid hold says how long is left
 * ("Pay within 8:47") instead of only "Awaiting payment". After it ends it
 * says so until the page is reloaded and the booking shows as Expired.
 */
export function HoldTimer({ expiresAt }: { expiresAt: string | null }) {
  const left = useSecondsLeft(expiresAt);
  if (left === null) return <Badge variant="secondary">Hold ended</Badge>;
  return (
    <Badge
      suppressHydrationWarning
      variant={left <= 60 ? "destructive" : "warning"}
      className="font-mono tabular-nums"
    >
      Pay within {formatLeft(left)}
    </Badge>
  );
}
