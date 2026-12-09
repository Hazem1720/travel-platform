"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, XCircle } from "lucide-react";
import { toast } from "sonner";

import { refreshUnreadCount } from "@/components/notifications/unread-count";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError, api, errorMessage, unwrap } from "@/lib/api/client";
import type { Schema } from "@/lib/api/types";
import { money } from "@/lib/flights/format";

type Quote =
  Schema<"FlightCancellationQuoteDto"> | Schema<"HotelCancellationQuoteDto">;

/**
 * FLT-26 / HTL-21 / PAY-03: shows the refund the provider's tiers give right
 * now, then cancels the whole booking with exactly that amount (the backend
 * answers 409 if it changed meanwhile, e.g. a day passed).
 */
export function CancelBookingButton({
  type,
  bookingId,
  compact = false,
}: {
  type: "flight" | "hotel";
  bookingId: string;
  /** A small "Cancel" for a list row instead of the full-size button. */
  compact?: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function loadQuote() {
    setQuote(null);
    setError(null);
    try {
      setQuote(
        type === "flight"
          ? await unwrap(
              api.GET("/api/flight-bookings/{id}/cancellation", {
                params: { path: { id: bookingId } },
              }),
            )
          : await unwrap(
              api.GET("/api/hotel-bookings/{id}/cancellation", {
                params: { path: { id: bookingId } },
              }),
            ),
      );
    } catch (err) {
      // 409: no longer cancellable (departed or checked in, already cancelled).
      setError(errorMessage(err));
    }
  }

  async function confirm(e: React.MouseEvent) {
    e.preventDefault();
    if (!quote) return;
    setPending(true);
    setError(null);
    try {
      const body = { refundAmount: quote.refundAmount };
      const params = { path: { id: bookingId } };
      if (type === "flight") {
        await unwrap(
          api.POST("/api/flight-bookings/{id}/cancel", { params, body }),
        );
      } else {
        await unwrap(
          api.POST("/api/hotel-bookings/{id}/cancel", { params, body }),
        );
      }
      toast.success(
        quote.refundAmount > 0
          ? `Cancelled. ${money(quote.refundAmount)} is being refunded to your card.`
          : "Cancelled.",
      );
      setOpen(false);
      router.refresh();
      // The backend sent a "booking cancelled" notification (GEN-01).
      void refreshUnreadCount();
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        // The refund changed (e.g. a day passed): show the new one.
        toast.info(err.message);
        await loadQuote();
      } else {
        setError(errorMessage(err));
      }
    } finally {
      setPending(false);
    }
  }

  const when = type === "flight" ? "departure" : "check-in";
  const days =
    quote &&
    ("daysBeforeDeparture" in quote
      ? quote.daysBeforeDeparture
      : quote.daysBeforeCheckIn);

  return (
    <AlertDialog
      open={open}
      onOpenChange={(o) => {
        if (pending) return;
        setOpen(o);
        if (o) void loadQuote();
      }}
    >
      <AlertDialogTrigger asChild>
        <Button
          variant="outline"
          size={compact ? "sm" : "default"}
          className="text-destructive"
        >
          <XCircle /> Cancel{" "}
          {/* Compact rows show "Cancel"; screen readers still hear what. */}
          <span className={compact ? "sr-only" : undefined}>
            {type === "flight" ? "booking" : "reservation"}
          </span>
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            Cancel this {type === "flight" ? "booking" : "reservation"}?
          </AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="grid gap-3 text-sm">
              {error ? (
                <Alert variant="destructive">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              ) : !quote ? (
                <Skeleton className="h-20 w-full rounded-xl" />
              ) : (
                <>
                  <p>
                    {type === "flight"
                      ? "The whole booking is cancelled (both flights of a round trip) and the seats are released."
                      : "The whole reservation is cancelled and all its rooms are released."}
                  </p>
                  {/* A small receipt: dashed edge, mono figures (Departures Board Rule). */}
                  <div className="grid gap-2 rounded-xl border border-dashed p-4 text-foreground">
                    <div className="flex justify-between gap-4">
                      <span>You paid</span>
                      <span className="font-mono tabular-nums">
                        {money(quote.totalAmount)}
                      </span>
                    </div>
                    <div className="flex justify-between gap-4 font-semibold">
                      <span>
                        Refund ({quote.refundPercent}%, {days} day
                        {days === 1 ? "" : "s"} before {when})
                      </span>
                      <span className="font-mono tabular-nums">
                        {money(quote.refundAmount)}
                      </span>
                    </div>
                  </div>
                  {quote.refundAmount === 0 && (
                    <p>
                      You will get no refund under the provider&apos;s policy.
                    </p>
                  )}
                </>
              )}
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Keep it</AlertDialogCancel>
          <AlertDialogAction
            onClick={confirm}
            disabled={pending || !quote}
            className={buttonVariants({ variant: "destructive" })}
          >
            {pending && <Loader2 className="animate-spin" />}
            {!quote
              ? "Cancel"
              : quote.refundAmount > 0
                ? `Cancel and refund ${money(quote.refundAmount)}`
                : "Cancel without refund"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
