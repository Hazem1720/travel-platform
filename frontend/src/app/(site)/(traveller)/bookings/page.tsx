import type { Metadata } from "next";
import Link from "next/link";
import { BedDouble, ChevronRight, Plane } from "lucide-react";

import { EmptyState } from "@/components/common/empty-state";
import { PageHeader } from "@/components/common/page-header";
import { Pagination } from "@/components/common/pagination";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { serverApi } from "@/lib/api/server";
import type { Schema } from "@/lib/api/types";
import { BOOKING_STATUS } from "@/lib/bookings/status";
import { money } from "@/lib/flights/format";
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

/** "2026-12-13T19:40:00.000Z" -> "13 Dec 2026" (dates only; times are local on the details page). */
function day(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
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
  const page = Math.max(1, Number(one(params.page)) || 1);

  const api = await serverApi();
  const query = { params: { query: { group, page, limit: 10 } } };
  const result =
    kind === "flights"
      ? await api.GET("/api/flight-bookings", query)
      : await api.GET("/api/hotel-bookings", query);
  const list = result.data;

  return (
    <div className="space-y-6">
      <PageHeader
        title="My bookings"
        description="Your flights and hotel stays. Open one for details, the e-ticket or to cancel."
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2" role="tablist" aria-label="Booking type">
          {KINDS.map(({ value, label, icon: Icon }) => (
            <Button
              key={value}
              asChild
              variant={kind === value ? "default" : "outline"}
              size="sm"
            >
              <Link
                href={href(value, group)}
                role="tab"
                aria-selected={kind === value}
              >
                <Icon /> {label}
              </Link>
            </Button>
          ))}
        </div>
        <div
          className="flex rounded-lg border p-1"
          role="tablist"
          aria-label="Group"
        >
          {GROUPS.map(({ value, label }) => (
            <Link
              key={value}
              href={href(kind, value)}
              role="tab"
              aria-selected={group === value}
              className={cn(
                "rounded-md px-3 py-1 text-sm transition-colors",
                group === value
                  ? "bg-secondary font-medium text-secondary-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {label}
            </Link>
          ))}
        </div>
      </div>

      {!list ? (
        <EmptyState
          title="Your bookings could not be loaded"
          description="Please refresh the page in a moment."
        />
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

function Row({
  href,
  title,
  lines,
  status,
  total,
}: {
  href: string;
  title: string;
  lines: string[];
  status: string;
  total: number;
}) {
  const s = BOOKING_STATUS[status] ?? { label: status, variant: "secondary" };
  return (
    <Link href={href} className="group">
      <Card className="py-0 transition-colors group-hover:border-primary">
        <CardContent className="flex flex-wrap items-center gap-4 p-4">
          <div className="min-w-0 flex-1 space-y-1">
            <p className="font-medium">{title}</p>
            {lines.map((line) => (
              <p key={line} className="text-sm text-muted-foreground">
                {line}
              </p>
            ))}
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right">
              <Badge variant={s.variant}>{s.label}</Badge>
              <p className="mt-1 text-sm font-medium tabular-nums">
                {money(total)}
              </p>
            </div>
            <ChevronRight className="size-4 text-muted-foreground" />
          </div>
        </CardContent>
      </Card>
    </Link>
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
      title={`${b.reference ?? "Awaiting payment"} · ${out.from} → ${out.to}${back ? " and back" : ""}`}
      lines={[
        b.segments
          .map((s) => `${s.flightNumber} on ${day(s.departureAt)}`)
          .join(", ") + ` · ${out.cabin}`,
        b.passengers.map((p) => p.fullName).join(", "),
      ]}
      status={b.status}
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
      title={`${b.reference ?? "Awaiting payment"} · ${b.hotelName}`}
      lines={[
        `${b.checkIn} to ${b.checkOut} · ${b.nights} night${b.nights === 1 ? "" : "s"}`,
        `${b.rooms.map((r) => r.name).join(", ")} · ${guests} guest${guests === 1 ? "" : "s"}`,
      ]}
      status={b.status}
      total={b.totalAmount}
    />
  );
}
