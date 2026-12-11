import type { Metadata } from "next";
import Link from "next/link";
import { BedDouble, ChevronRight, Plane } from "lucide-react";

import { EmptyState } from "@/components/common/empty-state";
import { PageHeader } from "@/components/common/page-header";
import { Pagination } from "@/components/common/pagination";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { HoldTimer } from "@/components/payments/hold-timer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ApiError, errorMessage } from "@/lib/api/errors";
import { serverApi } from "@/lib/api/server";
import type { Schema } from "@/lib/api/types";
import { BOOKING_STATUS } from "@/lib/bookings/status";
import { destination } from "@/lib/destinations";
import { localDate, money } from "@/lib/flights/format";
import { roomLabel } from "@/lib/hotels/search";
import { cn } from "@/lib/utils";

// Rendering: Dynamic SSR (session).
export const metadata: Metadata = { title: "My bookings" };

const KINDS = [
  { value: "flights", label: "Flights", icon: Plane },
  { value: "hotels", label: "Hotels", icon: BedDouble },
] as const;
const GROUPS = [
  { value: "upcoming", label: "Upcoming" },
  { value: "past", label: "Past" },
  { value: "cancelled", label: "Cancelled" },
] as const;

type Kind = (typeof KINDS)[number]["value"];
type Group = (typeof GROUPS)[number]["value"];

function one(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

function href(kind: Kind, group: Group, page = 1): string {
  const q = new URLSearchParams({ type: kind, group });
  if (page > 1) q.set("page", String(page));
  return `/bookings?${q}`;
}

/** "?page=2" -> 2. Anything else ("abc", "0", "1.5") -> 1: the backend only takes whole pages. */
function parsePage(value: string): number {
  const page = Number(value);
  return Number.isSafeInteger(page) && page >= 1 ? page : 1;
}

/**
 * A departure in the departure airport's own time zone, as every flight time
 * on the site (CLAUDE.md: never assume UTC): "Sat 13 Dec 2026, 08:00".
 * The list only sends UTC, so the zone comes from the reference airports;
 * an unknown airport falls back to UTC and says so.
 */
function departure(iso: string, airport: string): string {
  const timeZone = destination(airport)?.timeZone;
  const text = new Date(iso).toLocaleString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: timeZone ?? "UTC",
  });
  return timeZone ? text : `${text} UTC`;
}

/**
 * FLT-25 / HTL-20: the traveller's flight bookings and hotel reservations,
 * grouped as Upcoming, Past and Cancelled, 10 per page (GEN-05). Each row
 * opens the full details (and cancellation there).
 */
export default async function MyBookingsPage({
  searchParams,
}: PageProps<"/bookings">) {
  const params = await searchParams;
  const kind: Kind = one(params.type) === "hotels" ? "hotels" : "flights";
  const groupParam = one(params.group);
  const group: Group = GROUPS.some((g) => g.value === groupParam)
    ? (groupParam as Group)
    : "upcoming";
  const page = parsePage(one(params.page));

  const api = await serverApi();
  const query = { params: { query: { group, page, limit: 10 } } };
  const result =
    kind === "flights"
      ? await api.GET("/api/flight-bookings", query)
      : await api.GET("/api/hotel-bookings", query);
  const list = result.data;
  const loadError = list
    ? null
    : errorMessage(new ApiError(result.response.status, result.error));

  return (
    <div className="space-y-6">
      <PageHeader
        title="My bookings"
        description="Your flights and hotel stays. Open one for its details, payment, e-ticket or cancellation."
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Links, not ARIA tabs: each choice is its own URL, and the current
            one is marked with aria-current. */}
        <nav className="flex gap-2" aria-label="Booking type">
          {KINDS.map(({ value, label, icon: Icon }) => (
            <Button
              key={value}
              asChild
              variant={kind === value ? "default" : "outline"}
              size="sm"
            >
              <Link
                href={href(value, group)}
                aria-current={kind === value ? "page" : undefined}
              >
                <Icon /> {label}
              </Link>
            </Button>
          ))}
        </nav>
        <nav
          className="flex rounded-xl border bg-card p-1"
          aria-label="Bookings to show"
        >
          {GROUPS.map(({ value, label }) => (
            <Link
              key={value}
              href={href(kind, value)}
              aria-current={group === value ? "page" : undefined}
              className={cn(
                "rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors",
                group === value
                  ? "bg-secondary text-secondary-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {label}
            </Link>
          ))}
        </nav>
      </div>

      {!list ? (
        <Alert variant="destructive">
          <AlertTitle>Your bookings could not be loaded</AlertTitle>
          <AlertDescription>{loadError}</AlertDescription>
        </Alert>
      ) : list.data.length === 0 ? (
        <EmptyState
          icon={kind === "flights" ? Plane : BedDouble}
          title={`No ${group} ${kind === "flights" ? "flight bookings" : "hotel stays"}`}
          action={
            group === "upcoming" ? (
              <Button asChild>
                <Link href={kind === "flights" ? "/flights" : "/hotels"}>
                  {kind === "flights" ? "Search flights" : "Find a hotel"}
                </Link>
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid gap-3">
          {kind === "flights"
            ? (list.data as Schema<"FlightBookingSummaryDto">[]).map((b) => (
                <FlightRow key={b._id} booking={b} />
              ))
            : (list.data as Schema<"HotelBookingSummaryDto">[]).map((b) => (
                <HotelRow key={b._id} booking={b} />
              ))}
          <Pagination
            page={list.meta.page}
            totalPages={list.meta.totalPages}
            href={(p) => href(kind, group, p)}
          />
        </div>
      )}
    </div>
  );
}

/**
 * One booking as a paper ticket row (DESIGN.md): the title in the display
 * face, the reference and total in mono. Rows with a details page are links;
 * the others carry their action (cancel) in the row.
 */
function Row({
  href,
  title,
  reference,
  lines,
  status,
  expiresAt,
  total,
  action,
}: {
  href?: string;
  title: string;
  reference: string | null;
  lines: string[];
  status: string;
  expiresAt?: string | null;
  total: number;
  action?: React.ReactNode;
}) {
  const s = BOOKING_STATUS[status] ?? { label: status, variant: "secondary" };
  const body = (
    <>
      <div className="min-w-0 flex-1 space-y-1.5">
        <p className="font-mono text-[12px] font-semibold tracking-[0.08em] text-muted-foreground uppercase">
          {reference ?? "No reference yet"}
        </p>
        <p className="font-heading text-lg leading-tight font-bold text-balance">
          {title}
        </p>
        {lines.map((line) => (
          <p key={line} className="text-sm text-muted-foreground">
            {line}
          </p>
        ))}
      </div>
      {/* Phones: a stub under a dashed tear line. Wider: a column on the right. */}
      <div className="flex w-full items-center gap-3 border-t border-dashed pt-3 sm:w-auto sm:border-0 sm:pt-0">
        <div className="flex flex-1 flex-wrap items-center justify-between gap-x-3 gap-y-1.5 sm:grid sm:flex-none sm:justify-items-end sm:text-right">
          {status === "PendingPayment" ? (
            <HoldTimer expiresAt={expiresAt ?? null} />
          ) : (
            <Badge variant={s.variant}>{s.label}</Badge>
          )}
          <p className="font-mono text-base font-semibold tabular-nums">
            {money(total)}
          </p>
          {action}
        </div>
        {href && (
          <ChevronRight
            aria-hidden
            className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5"
          />
        )}
      </div>
    </>
  );
  const box =
    "flex flex-wrap items-center gap-4 rounded-[20px] border bg-card px-5 py-4 text-card-foreground sm:px-6";
  return href ? (
    <Link
      href={href}
      className={cn(
        box,
        "group transition-colors hover:border-primary focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none",
      )}
    >
      {body}
    </Link>
  ) : (
    <div className={box}>{body}</div>
  );
}

function FlightRow({
  booking: b,
}: {
  booking: Schema<"FlightBookingSummaryDto">;
}) {
  const out = b.segments[0];
  const back = b.segments[1];
  return (
    <Row
      href={`/bookings/flights/${b._id}`}
      title={`${out.from} → ${out.to}${back ? " and back" : ""}`}
      reference={b.reference}
      lines={[
        ...b.segments.map(
          (s) => `${s.flightNumber} · ${departure(s.departureAt, s.from)}`,
        ),
        `${out.cabin} · ${b.passengers.map((p) => p.fullName).join(", ")}`,
      ]}
      status={b.status}
      expiresAt={b.expiresAt}
      total={b.totalAmount}
    />
  );
}

function HotelRow({
  booking: b,
}: {
  booking: Schema<"HotelBookingSummaryDto">;
}) {
  const guests = b.guests.adults + b.guests.children;
  return (
    <Row
      href={`/bookings/hotels/${b._id}`}
      title={b.hotelName}
      reference={b.reference}
      lines={[
        `${localDate(b.checkIn)} to ${localDate(b.checkOut)} · ${b.nights} night${b.nights === 1 ? "" : "s"}`,
        `${b.rooms.map(roomLabel).join(", ")} · ${guests} guest${guests === 1 ? "" : "s"}`,
      ]}
      status={b.status}
      expiresAt={b.expiresAt}
      total={b.totalAmount}
    />
  );
}
