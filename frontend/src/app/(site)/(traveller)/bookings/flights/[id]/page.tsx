import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CircleCheck } from "lucide-react";

import { PageHeader } from "@/components/common/page-header";
import { CancelBookingButton } from "@/components/bookings/cancel-booking-button";
import { ETicketButton } from "@/components/flights/e-ticket-button";
import { SeatPicker } from "@/components/flights/seat-picker";
import { PayPanel } from "@/components/payments/pay-panel";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { serverApi } from "@/lib/api/server";
import type { Schema } from "@/lib/api/types";
import { BOOKING_STATUS, holdIsActive } from "@/lib/bookings/status";
import { duration, localDate, localTime, money } from "@/lib/flights/format";

// Rendering: Dynamic SSR (session; the status changes when the payment lands).
export const metadata: Metadata = { title: "Flight booking" };

type Booking = Schema<"FlightBookingViewDto">;

/**
 * One flight booking of the logged-in traveller: pay it while it is held
 * (PAY-01, PAY-02), the confirmation with reference and e-ticket (FLT-23),
 * seats (FLT-28), flights, passengers and price (FLT-21).
 */
export default async function FlightBookingPage({
  params,
}: PageProps<"/bookings/flights/[id]">) {
  const { id } = await params;
  const api = await serverApi();
  const { data: booking, response } = await api.GET(
    "/api/flight-bookings/{id}",
    { params: { path: { id } } },
  );
  if (!response.ok || !booking) notFound();

  const pending =
    booking.status === "PendingPayment" && holdIsActive(booking.expiresAt);
  const policies = pending
    ? ((
        await api.GET("/api/bookings/{type}/{id}/policies", {
          params: { path: { type: "flight", id } },
        })
      ).data ?? null)
    : null;
  const status = BOOKING_STATUS[booking.status];
  const seatsOpen =
    pending || booking.status === "Confirmed" || booking.status === "Completed";

  return (
    <div className="space-y-8">
      <Button variant="ghost" size="sm" asChild className="-ml-2">
        <Link href="/bookings">
          <ArrowLeft /> My bookings
        </Link>
      </Button>
      <PageHeader
        title={
          booking.reference ? `Booking ${booking.reference}` : "Your booking"
        }
        description={`${booking.segments.map((s) => `${s.from} → ${s.to}`).join(", ")} · ${booking.passengers.length} passenger${booking.passengers.length === 1 ? "" : "s"}`}
        actions={
          <Badge variant={status.variant} className="text-sm">
            {status.label}
          </Badge>
        }
      />

      {booking.status === "Confirmed" && (
        <Alert>
          <CircleCheck />
          <AlertTitle>Your booking is confirmed</AlertTitle>
          <AlertDescription>
            Reference {booking.reference}. We also sent you a notification with
            the details. Download your e-ticket below.
          </AlertDescription>
        </Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr] lg:items-start">
        <div className="grid gap-6">
          {pending && (
            <PayPanel
              type="flight"
              bookingId={booking._id}
              total={booking.totalAmount}
              expiresAt={booking.expiresAt}
              policies={policies}
              statusPath={`/api/flight-bookings/${booking._id}`}
            />
          )}
          {booking.status === "PendingPayment" && !pending && (
            <Alert variant="destructive">
              <AlertTitle>The 10-minute hold has ended</AlertTitle>
              <AlertDescription>
                The seats were released. Search again to book.
              </AlertDescription>
            </Alert>
          )}

          <Flights booking={booking} />
          {seatsOpen && <SeatPicker bookingId={booking._id} />}
        </div>

        <aside className="grid gap-6">
          {booking.reference &&
            (booking.status === "Confirmed" ||
              booking.status === "Completed") && (
              <Card>
                <CardHeader>
                  <CardTitle>E-ticket</CardTitle>
                  <CardDescription>
                    PDF with the reference, flights and passengers.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ETicketButton
                    bookingId={booking._id}
                    reference={booking.reference}
                  />
                </CardContent>
              </Card>
            )}
          <PriceCard booking={booking} />
          {booking.status === "Confirmed" && (
            <Card>
              <CardHeader>
                <CardTitle>Cancel</CardTitle>
                <CardDescription>
                  Any time before departure. The refund follows the
                  airline&apos;s policy and is shown before you confirm.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <CancelBookingButton type="flight" bookingId={booking._id} />
              </CardContent>
            </Card>
          )}
          <Card>
            <CardHeader>
              <CardTitle>Passengers</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="divide-y text-sm">
                {booking.passengers.map((p, i) => (
                  <li key={i} className="flex justify-between gap-3 py-2">
                    <span className="font-medium">{p.fullName}</span>
                    <span className="text-muted-foreground capitalize">
                      {p.type}
                      {p.extraBags?.length
                        ? ` · ${p.extraBags.length} extra bag${p.extraBags.length === 1 ? "" : "s"}`
                        : ""}
                    </span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}

function Flights({ booking }: { booking: Booking }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Flights</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-4">
        {booking.segments.map((s, i) => {
          const minutes = Math.round(
            (Date.parse(s.arrival.utc) - Date.parse(s.departure.utc)) / 60000,
          );
          return (
            <div key={s.flightId} className="grid gap-1 text-sm">
              {i > 0 && <Separator className="mb-3" />}
              <p className="font-medium">
                {i === 0 ? "Out" : "Back"}: {s.from} → {s.to} · {s.flightNumber}
              </p>
              <p className="text-muted-foreground">
                {localDate(s.departure.local)}, {localTime(s.departure.local)} →{" "}
                {localTime(s.arrival.local)} ({duration(minutes)}), local times
              </p>
              <p className="text-muted-foreground">
                {s.cabin} · {s.seats} seat{s.seats === 1 ? "" : "s"}
              </p>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}

function PriceCard({ booking }: { booking: Booking }) {
  const fares = booking.segments.reduce((sum, s) => sum + s.fares, 0);
  const bags = booking.segments.reduce((sum, s) => sum + s.baggageFees, 0);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Price</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-2 text-sm">
        <div className="flex justify-between">
          <span>Fares</span>
          <span className="tabular-nums">{money(fares)}</span>
        </div>
        <div className="flex justify-between">
          <span>Extra bags</span>
          <span className="tabular-nums">{money(bags)}</span>
        </div>
        <Separator />
        <div className="flex justify-between text-base font-semibold">
          <span>Total</span>
          <span className="tabular-nums">{money(booking.totalAmount)}</span>
        </div>
        {booking.refunds?.map((r) => (
          <div
            key={r._id}
            className="flex justify-between text-muted-foreground"
          >
            <span>Refund ({r.status})</span>
            <span className="tabular-nums">-{money(r.amount)}</span>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
