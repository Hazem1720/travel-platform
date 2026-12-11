import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CircleCheck } from "lucide-react";

import { PageHeader } from "@/components/common/page-header";
import { CancelBookingButton } from "@/components/bookings/cancel-booking-button";
import { ETicketButton } from "@/components/flights/e-ticket-button";
import { SeatPicker } from "@/components/flights/seat-picker";
import { Barcode, FlightPass } from "@/components/flights/flight-pass";
import { HoldBar } from "@/components/payments/hold-bar";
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
import { routeBars } from "@/lib/barcode";
import { destination } from "@/lib/destinations";
import {
  dayShift,
  duration,
  localDate,
  localTime,
  money,
} from "@/lib/flights/format";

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
  const out = booking.segments[0];
  const searchAgain = out
    ? `/flights?${new URLSearchParams({
        from: out.from,
        to: out.to,
        date: out.departure.local.slice(0, 10),
      })}`
    : "/flights";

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

      {pending && (
        <HoldBar
          expiresAt={booking.expiresAt}
          total={booking.totalAmount}
          what="seats"
        />
      )}

      <section aria-label="Flights" className="grid gap-5">
        {booking.segments.map((seg, i) => (
          <SegmentPass
            key={seg.flightId}
            booking={booking}
            segment={seg}
            leg={
              booking.segments.length > 1 ? (i === 0 ? "Out" : "Back") : null
            }
          />
        ))}
      </section>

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
              again={{ href: searchAgain, label: "Search this route again" }}
            />
          )}
          {/* F32: also once the server has marked it Expired (the minute
              job, or the traveller released it), not only in the minute
              before that. */}
          {((booking.status === "PendingPayment" && !pending) ||
            booking.status === "Expired") && (
            <Alert variant="destructive">
              <AlertTitle>The hold has ended</AlertTitle>
              <AlertDescription>
                The seats were released.{" "}
                <Link
                  href={searchAgain}
                  className="font-semibold underline underline-offset-4"
                >
                  Search this route again
                </Link>
              </AlertDescription>
            </Alert>
          )}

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

/**
 * One flight of the booking printed as a boarding pass. The stub is a
 * record, not an action: teal, with the booking reference and a barcode
 * drawn from it once the booking is paid.
 */
function SegmentPass({
  booking,
  segment: s,
  leg,
}: {
  booking: Booking;
  segment: Booking["segments"][number];
  leg: string | null;
}) {
  const minutes = Math.round(
    (Date.parse(s.arrival.utc) - Date.parse(s.departure.utc)) / 60000,
  );
  const shift = dayShift(s.departure.local, s.arrival.local);
  return (
    <FlightPass
      head={
        <span className="min-w-0">
          <span className="block font-bold">
            {leg ? `${leg} · ` : ""}Flight {s.flightNumber}
          </span>
          <span className="font-mono text-xs font-semibold tracking-[0.08em] text-muted-foreground uppercase">
            {localDate(s.departure.local)}
          </span>
        </span>
      }
      from={{ code: s.from, name: destination(s.from)?.city ?? s.from }}
      to={{ code: s.to, name: destination(s.to)?.city ?? s.to }}
      cells={[
        {
          label: "Departs",
          value: (
            <span className="font-mono tabular-nums">
              {localTime(s.departure.local)}
            </span>
          ),
          sub: "Local time",
        },
        {
          label: "Arrives",
          value: (
            <span className="font-mono tabular-nums">
              {localTime(s.arrival.local)}
              {shift && (
                <sup className="ml-0.5 text-xs font-bold text-primary">
                  {shift}
                </sup>
              )}
            </span>
          ),
          sub: duration(minutes),
        },
        { label: "Cabin", value: s.cabin },
        {
          label: "Seats",
          value: s.seats,
          sub: `${booking.passengers.length} passenger${booking.passengers.length === 1 ? "" : "s"}`,
        },
      ]}
      stub={
        <>
          <div>
            <p className="font-mono text-[11px] font-semibold tracking-[0.12em] uppercase opacity-75">
              Reference
            </p>
            <p className="font-heading text-[1.7rem] leading-tight font-extrabold break-all">
              {booking.reference ?? "Not yet"}
            </p>
            {!booking.reference && (
              <p className="mt-1 text-sm font-semibold opacity-80">
                Given once you pay
              </p>
            )}
          </div>
          {booking.reference && (
            <Barcode bars={routeBars(booking.reference + s.flightNumber, 40)} />
          )}
        </>
      }
    />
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
        <div className="flex items-baseline justify-between text-base font-bold">
          <span>Total</span>
          <span className="font-heading text-xl tabular-nums">
            {money(booking.totalAmount)}
          </span>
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
