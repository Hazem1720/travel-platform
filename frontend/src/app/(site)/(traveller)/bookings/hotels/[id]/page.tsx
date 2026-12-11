import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CircleCheck, MapPin, Users } from "lucide-react";

import { PageHeader } from "@/components/common/page-header";
import { CancelBookingButton } from "@/components/bookings/cancel-booking-button";
import { Barcode } from "@/components/flights/flight-pass";
import { HotelPhoto } from "@/components/hotels/hotel-bits";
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
import { routeBars } from "@/lib/barcode";
import { BOOKING_STATUS, holdIsActive } from "@/lib/bookings/status";
import { destinationByCity } from "@/lib/destinations";
import { plural, roomLabel, stayDate } from "@/lib/hotels/search";
import { formatCents } from "@/lib/money";

// Rendering: Dynamic SSR (session; the status changes when the payment lands).
export const metadata: Metadata = { title: "Hotel booking" };

type Booking = Schema<"HotelBookingViewDto">;

const label =
  "font-mono text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase";

// The four ruled cells: two by two on phones, one row from `sm`.
const CELL_EDGES = [
  "pl-0",
  "border-l",
  "max-sm:border-t max-sm:pl-0 sm:border-l",
  "border-l max-sm:border-t",
];

/**
 * One hotel reservation of the logged-in traveller: pay it while it is held
 * (PAY-01, PAY-02), then the confirmation with its reference (HTL-17), the
 * rooms and guests, the price and refunds (PAY-03), and cancellation
 * (HTL-21).
 */
export default async function HotelBookingPage({
  params,
}: PageProps<"/bookings/hotels/[id]">) {
  const { id } = await params;
  const api = await serverApi();
  const { data: booking, response } = await api.GET(
    "/api/hotel-bookings/{id}",
    { params: { path: { id } } },
  );
  if (!response.ok || !booking) notFound();

  const pending =
    booking.status === "PendingPayment" && holdIsActive(booking.expiresAt);
  const policies = pending
    ? ((
        await api.GET("/api/bookings/{type}/{id}/policies", {
          params: { path: { type: "hotel", id } },
        })
      ).data ?? null)
    : null;
  const status = BOOKING_STATUS[booking.status];
  const guests = booking.rooms.reduce(
    (n, r) => n + r.adults + r.childAges.length,
    0,
  );

  return (
    <div className="space-y-8">
      <Button variant="ghost" size="sm" asChild className="-ml-2">
        <Link href="/bookings?type=hotels">
          <ArrowLeft /> My bookings
        </Link>
      </Button>
      <PageHeader
        title={booking.reference ? `Booking ${booking.reference}` : "Your stay"}
        description={`${booking.hotelName} · ${plural(booking.rooms.length, "room")} · ${plural(guests, "guest")}`}
        actions={
          <Badge variant={status.variant} className="text-sm">
            {status.label}
          </Badge>
        }
      />

      {booking.status === "Confirmed" && (
        <Alert variant="success">
          <CircleCheck />
          <AlertTitle>Your stay is confirmed</AlertTitle>
          <AlertDescription>
            Reference {booking.reference}. We also sent you a notification with
            the details.
          </AlertDescription>
        </Alert>
      )}

      {pending && booking.expiresAt && (
        <HoldBar
          expiresAt={booking.expiresAt}
          total={booking.totalAmount}
          what="rooms"
        />
      )}

      <StayPass booking={booking} />

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr] lg:items-start">
        <div className="grid gap-6">
          {pending && booking.expiresAt && (
            <PayPanel
              type="hotel"
              bookingId={booking._id}
              total={booking.totalAmount}
              expiresAt={booking.expiresAt}
              policies={policies}
              statusPath={`/api/hotel-bookings/${booking._id}`}
              again={{
                href: `/hotels/${booking.hotelId}`,
                label: "Pick the rooms again",
              }}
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
                The rooms were released.{" "}
                <Link
                  href={`/hotels/${booking.hotelId}`}
                  className="font-semibold underline underline-offset-4"
                >
                  Pick them again
                </Link>{" "}
                if they are still free.
              </AlertDescription>
            </Alert>
          )}

          <section aria-labelledby="rooms-title" className="grid gap-3">
            <h2
              id="rooms-title"
              className="text-[clamp(1.5rem,2.6vw,2rem)] font-extrabold"
            >
              Rooms and guests
            </h2>
            <ul className="grid gap-3">
              {booking.rooms.map((room) => (
                <li
                  key={room.roomId}
                  className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 rounded-[20px] border bg-card px-5 py-4 text-card-foreground"
                >
                  <div className="space-y-1">
                    <p className="flex items-baseline gap-3 text-lg font-bold">
                      {room.type}
                      <span className="font-mono text-xs font-semibold tracking-[0.1em] text-muted-foreground uppercase">
                        Room {room.name}
                      </span>
                    </p>
                    <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                      <Users className="size-4" aria-hidden />
                      {plural(room.adults, "adult")}
                      {room.childAges.length > 0 &&
                        ` · ${room.childAges.length === 1 ? "1 child" : `${room.childAges.length} children`} (${room.childAges.map((a) => (a === 0 ? "under 1" : a)).join(", ")})`}
                    </p>
                  </div>
                  <p className="text-right">
                    <span className="block font-mono font-semibold tabular-nums">
                      {formatCents(room.subtotal)}
                    </span>
                    <span className="text-sm text-muted-foreground">
                      {formatCents(room.pricePerNight)} ×{" "}
                      {plural(booking.nights, "night")}
                    </span>
                  </p>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <aside className="grid gap-6">
          <PriceCard booking={booking} />
          {booking.status === "Confirmed" && (
            <Card>
              <CardHeader>
                <CardTitle>Cancel</CardTitle>
                <CardDescription>
                  The whole stay, any time before check-in. The refund follows
                  the hotel&apos;s policy and is shown before you confirm.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <CancelBookingButton type="hotel" bookingId={booking._id} />
              </CardContent>
            </Card>
          )}
        </aside>
      </div>
    </div>
  );
}

/**
 * The stay printed as a pass: the city stamp, the hotel and its house times
 * on the paper; the stub is a record, not an action: teal, with the
 * reference and a barcode drawn from it once the stay is paid.
 */
function StayPass({ booking }: { booking: Booking }) {
  const hotel = booking.hotel;
  const place = hotel ? destinationByCity(hotel.cityId) : undefined;
  return (
    <div className="grid drop-shadow-[0_24px_30px_color-mix(in_oklch,var(--shadow-ink),transparent_84%)] lg:grid-cols-[minmax(0,1fr)_260px]">
      <div className="relative overflow-hidden rounded-t-[22px] bg-card text-card-foreground lg:rounded-l-[22px] lg:rounded-tr-none lg:ticket-notch lg:[--notch-x:100%]">
        <div
          aria-hidden
          className="absolute inset-x-0 top-0 z-10 h-2 livery-band"
        />
        <div className="grid md:grid-cols-[200px_minmax(0,1fr)]">
          <div className="h-40 md:h-auto">
            <HotelPhoto cityId={hotel?.cityId ?? ""} />
          </div>
          <div className="grid content-between gap-5 px-5 pt-7 pb-5 sm:px-7">
            <div className="space-y-1.5">
              <p className="text-2xl leading-tight font-bold text-balance">
                {hotel ? (
                  <Link
                    href={`/hotels/${hotel._id}`}
                    className="hover:underline"
                  >
                    {booking.hotelName}
                  </Link>
                ) : (
                  booking.hotelName
                )}
              </p>
              {hotel && (
                <p className="flex items-start gap-1.5 font-semibold text-muted-foreground">
                  <MapPin className="mt-1 size-4 shrink-0" aria-hidden />
                  {hotel.address}
                  {place ? `, ${place.city}` : ""}
                </p>
              )}
            </div>
            <dl className="grid grid-cols-2 border-t border-dashed sm:grid-cols-4">
              {[
                {
                  l: "Check-in",
                  v: stayDate(booking.checkIn),
                  sub: hotel ? `from ${hotel.checkInTime}` : null,
                },
                {
                  l: "Check-out",
                  v: stayDate(booking.checkOut),
                  sub: hotel ? `by ${hotel.checkOutTime}` : null,
                },
                {
                  l: "Stay",
                  v: plural(booking.nights, "night"),
                  sub: "Local times",
                },
                {
                  l: "Rooms",
                  v: String(booking.rooms.length),
                  sub: booking.rooms.map(roomLabel).join(", "),
                },
              ].map((c, i) => (
                <div
                  key={c.l}
                  className={`grid content-start gap-1 px-3 pt-4 ${CELL_EDGES[i]}`}
                >
                  <dt className={label}>{c.l}</dt>
                  <dd className="text-lg font-bold">{c.v}</dd>
                  {c.sub && (
                    <dd className="font-mono text-xs text-muted-foreground tabular-nums">
                      {c.sub}
                    </dd>
                  )}
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>
      <div className="relative grid content-between gap-5 rounded-b-[22px] bg-accent p-6 text-accent-foreground before:absolute before:inset-x-6 before:top-0 before:border-t-[2.5px] before:border-dashed before:border-current/30 lg:rounded-l-none lg:rounded-r-[22px] lg:ticket-notch lg:[--notch-x:0] lg:before:inset-x-auto lg:before:inset-y-6 lg:before:left-0 lg:before:border-t-0 lg:before:border-l-[2.5px]">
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
          <Barcode bars={routeBars(booking.reference, 40)} />
        )}
      </div>
    </div>
  );
}

function PriceCard({ booking }: { booking: Booking }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Price</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-2 text-sm">
        {booking.rooms.map((r) => (
          <div key={r.roomId} className="flex justify-between gap-3">
            <span>
              {r.type} · Room {r.name}
            </span>
            <span className="tabular-nums">{formatCents(r.subtotal)}</span>
          </div>
        ))}
        <Separator />
        <div className="flex items-baseline justify-between text-base font-bold">
          <span>Total</span>
          <span className="font-heading text-xl tabular-nums">
            {formatCents(booking.totalAmount)}
          </span>
        </div>
        {booking.refunds?.map((r) => (
          <div
            key={r._id}
            className="flex justify-between text-muted-foreground"
          >
            <span>Refund ({r.status})</span>
            <span className="tabular-nums">-{formatCents(r.amount)}</span>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
