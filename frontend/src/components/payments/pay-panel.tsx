"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { CreditCard, Loader2, ShieldCheck, TimerReset } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ApiError, api, errorMessage, unwrap } from "@/lib/api/client";
import type { Schema } from "@/lib/api/types";
import { money } from "@/lib/flights/format";
import {
  loadStripe,
  type StripeElements,
  type StripeInstance,
} from "@/lib/stripe";

type Policies = Schema<"BookingPoliciesDto">;
type BookingType = "flight" | "hotel";

function messageOf(err: unknown): string {
  // loadStripe() throws a plain Error whose message is meant for the user.
  if (
    err instanceof Error &&
    !(err instanceof ApiError) &&
    !(err instanceof TypeError)
  ) {
    return err.message;
  }
  return errorMessage(err);
}

/** "mm:ss" left until `until`, or null once it has passed. */
function useCountdown(until: string | null): string | null {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  if (!until) return null;
  const left = Math.max(0, Date.parse(until) - now);
  if (!left) return null;
  const s = Math.floor(left / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/**
 * PAY-01 / PAY-02 for a PendingPayment booking (flight or hotel):
 * 1. show the provider's policies and require the "I accept" tick,
 * 2. Stripe's Payment Element for the card (test mode: 4242 4242 4242 4242),
 * 3. after Stripe accepts, wait for the backend to confirm the booking (the
 *    webhook) and reload the page. All within the 10-minute hold.
 */
export function PayPanel({
  type,
  bookingId,
  total,
  expiresAt,
  policies,
  statusPath,
}: {
  type: BookingType;
  bookingId: string;
  total: number;
  expiresAt: string;
  policies: Policies | null;
  /** GET path that returns the booking with its status, polled after paying. */
  statusPath: string;
}) {
  const router = useRouter();
  const left = useCountdown(expiresAt);
  const [accepted, setAccepted] = useState(policies?.accepted ?? false);
  const [ticked, setTicked] = useState(false);
  const [step, setStep] = useState<
    | "idle"
    | "accepting"
    | "loading"
    | "ready"
    | "paying"
    | "confirming"
    | "waiting"
  >("idle");
  const [error, setError] = useState<string | null>(null);
  const stripeRef = useRef<{
    stripe: StripeInstance;
    elements: StripeElements;
  } | null>(null);
  const mountRef = useRef<HTMLDivElement>(null);

  // Once the policies are accepted: create the PaymentIntent and mount
  // Stripe's card form.
  useEffect(() => {
    if (!accepted || !left || stripeRef.current) return;
    let element: { destroy: () => void } | null = null;
    let cancelled = false;
    setStep("loading");
    (async () => {
      try {
        const [stripe, payment] = await Promise.all([
          loadStripe(),
          unwrap(
            api.POST("/api/bookings/{type}/{id}/pay", {
              params: { path: { type, id: bookingId } },
            }),
          ),
        ]);
        if (cancelled || !mountRef.current) return;
        const elements = stripe.elements({
          clientSecret: payment.clientSecret,
          appearance: { theme: "stripe" },
        });
        const card = elements.create("payment");
        // E.g. a publishable key from another Stripe account than the
        // backend's secret key: Stripe cannot find the PaymentIntent.
        card.on("loaderror", (e) => {
          setError(e.error?.message ?? "The card form could not be loaded.");
          setStep("idle");
        });
        card.mount(mountRef.current);
        element = card;
        stripeRef.current = { stripe, elements };
        setStep("ready");
      } catch (err) {
        if (!cancelled) {
          setError(messageOf(err));
          setStep("idle");
        }
      }
    })();
    return () => {
      cancelled = true;
      element?.destroy();
      stripeRef.current = null;
    };
    // `left` only matters for the first mount; re-running every second
    // would remount the card form.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accepted, type, bookingId]);

  async function accept() {
    setStep("accepting");
    setError(null);
    try {
      await unwrap(
        api.POST("/api/bookings/{type}/{id}/accept-policies", {
          params: { path: { type, id: bookingId } },
          body: { accepted: true },
        }),
      );
      setAccepted(true);
    } catch (err) {
      setError(errorMessage(err));
      setStep("idle");
    }
  }

  async function pay() {
    if (!stripeRef.current) return;
    setStep("paying");
    setError(null);
    const { stripe, elements } = stripeRef.current;
    const result = await stripe.confirmPayment({
      elements,
      confirmParams: { return_url: window.location.href },
      redirect: "if_required",
    });
    if (result.error) {
      // A declined card: the same PaymentIntent can be retried in the hold.
      setError(result.error.message ?? "The payment failed. Try again.");
      setStep("ready");
      return;
    }
    // Stripe accepted the card; the booking is confirmed by the webhook.
    setStep("confirming");
    for (let i = 0; i < 20; i++) {
      await new Promise((r) => setTimeout(r, 1500));
      const res = await fetch(statusPath).catch(() => null);
      const booking = res?.ok ? await res.json() : null;
      if (booking && booking.status !== "PendingPayment") {
        router.refresh();
        return;
      }
    }
    // Paid, but the webhook has not arrived yet: do not offer to pay again.
    setStep("waiting");
  }

  if (!left) {
    return (
      <Alert variant="destructive">
        <TimerReset />
        <AlertTitle>The 10-minute hold has ended</AlertTitle>
        <AlertDescription>
          The seats or rooms were released. Search again to book.
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <Card className="border-2 border-accent">
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center justify-between gap-2">
          <span>Complete your payment</span>
          <span className="rounded-full bg-warning px-3 py-1 font-mono text-sm font-bold text-warning-foreground tabular-nums">
            {left} left
          </span>
        </CardTitle>
        <CardDescription>
          Total {money(total)}. Your booking is held until the timer ends.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-5">
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {step === "waiting" && (
          <Alert>
            <AlertTitle>Payment received</AlertTitle>
            <AlertDescription>
              Stripe accepted your card. Confirming the booking is taking longer
              than usual; refresh this page in a minute. You will not be charged
              twice.
            </AlertDescription>
          </Alert>
        )}

        {!accepted ? (
          <div className="grid gap-4">
            <PoliciesSummary policies={policies} />
            <label className="flex items-start gap-3 text-sm">
              <input
                type="checkbox"
                className="mt-0.5 size-4 accent-primary"
                checked={ticked}
                onChange={(e) => setTicked(e.target.checked)}
              />
              <span>
                I have read and accept the cancellation and other policies
                above.
              </span>
            </label>
            <Button onClick={accept} disabled={!ticked || step === "accepting"}>
              {step === "accepting" ? (
                <Loader2 className="animate-spin" />
              ) : (
                <ShieldCheck />
              )}
              Accept and continue to payment
            </Button>
          </div>
        ) : (
          <div className="grid gap-4">
            <div ref={mountRef} className="min-h-24" />
            {step === "loading" && (
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin" /> Loading the secure
                card form…
              </p>
            )}
            <Button
              size="lg"
              variant="accent"
              onClick={pay}
              disabled={step !== "ready"}
            >
              {step === "paying" || step === "confirming" ? (
                <Loader2 className="animate-spin" />
              ) : (
                <CreditCard />
              )}
              {step === "confirming"
                ? "Confirming your booking…"
                : `Pay ${money(total)}`}
            </Button>
            <p className="text-xs text-muted-foreground">
              Card details go straight to Stripe. Test card: 4242 4242 4242
              4242, any future date, any CVC.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function PoliciesSummary({ policies }: { policies: Policies | null }) {
  if (!policies) return null;
  const tiers = policies.cancellationTiers;
  return (
    <div className="grid gap-2 rounded-xl border border-dashed p-4 text-sm">
      <p className="font-medium">Policies of {policies.provider.name}</p>
      {tiers.length ? (
        <ul className="list-disc pl-5 text-muted-foreground">
          {tiers.map((t) => (
            <li key={t.daysBefore}>
              {t.refundPercent}% refund when cancelled {t.daysBefore}+ day
              {t.daysBefore === 1 ? "" : "s"} before{" "}
              {policies.type === "flight" ? "departure" : "check-in"}
            </li>
          ))}
          <li>No refund after that</li>
        </ul>
      ) : (
        <p className="text-muted-foreground">No refund on cancellation.</p>
      )}
      {policies.baggage &&
        (policies.baggage.maxExtraBags > 0 &&
        policies.baggage.extraBagPrice > 0 ? (
          <p className="text-muted-foreground">
            Extra bags: {money(policies.baggage.extraBagPrice)} each, up to{" "}
            {policies.baggage.maxExtraBags} per passenger.
          </p>
        ) : (
          <p className="text-muted-foreground">
            This airline sells no extra bags.
          </p>
        ))}
      {policies.checkInTime && (
        <p className="text-muted-foreground">
          Check-in from {policies.checkInTime}, check-out by{" "}
          {policies.checkOutTime}.
        </p>
      )}
    </div>
  );
}
