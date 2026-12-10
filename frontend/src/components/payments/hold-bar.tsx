"use client";

import { Timer } from "lucide-react";

import { Button } from "@/components/ui/button";
import { money } from "@/lib/flights/format";
import { formatLeft, useSecondsLeft } from "@/lib/payments/countdown";
import { cn } from "@/lib/utils";

/**
 * PAY-01, GEN-16: a held booking's clock, above its ticket and pinned under
 * the header while the page scrolls, so the one thing that can cost the
 * traveller the booking is never off screen. "Pay now" jumps to the payment
 * panel (id="pay"). Screen readers hear it at 5 minutes and at 1 minute; in
 * the last minute it turns red. Hidden once the hold ends (the payment panel
 * then says so).
 */
export function HoldBar({
  expiresAt,
  total,
  what,
}: {
  expiresAt: string;
  total: number;
  what: "seats" | "rooms";
}) {
  const left = useSecondsLeft(expiresAt);
  if (left === null) return null;
  const urgent = left <= 60;
  const notice =
    left <= 60
      ? `Less than a minute left to pay. The ${what} are released after that.`
      : left <= 300
        ? `Less than 5 minutes left to pay for these ${what}.`
        : "";

  return (
    <div
      className={cn(
        "sticky top-[4.5rem] z-30 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border-2 bg-card px-4 py-3 text-card-foreground transition-colors duration-300",
        urgent ? "border-destructive" : "border-accent",
      )}
    >
      <Timer
        aria-hidden
        className={cn("size-5 shrink-0", urgent && "text-destructive")}
      />
      <p className="min-w-0 flex-1 text-sm font-semibold">
        Your {what} are held for{" "}
        <span
          suppressHydrationWarning
          className={cn(
            "font-mono text-base font-bold tabular-nums",
            urgent && "text-destructive",
          )}
        >
          {formatLeft(left)}
        </span>
        <span className="text-muted-foreground"> · total </span>
        <span className="font-mono tabular-nums">{money(total)}</span>
      </p>
      <Button asChild size="sm" variant="accent" className="font-bold">
        <a href="#pay">Pay now</a>
      </Button>
      {/* Only the two milestones are announced, not every second. */}
      <p className="sr-only" aria-live="polite">
        {notice}
      </p>
    </div>
  );
}
