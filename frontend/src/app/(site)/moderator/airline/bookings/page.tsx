import type { Metadata } from "next";
import Link from "next/link";
import { Download, Plane, Ticket } from "lucide-react";

import { EmptyState } from "@/components/common/empty-state";
import { PageHeader } from "@/components/common/page-header";
import { Pagination } from "@/components/common/pagination";
import { Alert, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api/errors";
import { serverApi } from "@/lib/api/server";
import { requireUser } from "@/lib/auth/session";
import { BOOKING_STATUS } from "@/lib/bookings/status";
import { localDate, localTime } from "@/lib/flights/format";
import { cn } from "@/lib/utils";

// Rendering: Dynamic SSR (session).
export const metadata: Metadata = { title: "Bookings" };

function one(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v)?.trim() ?? "";
}

/**
 * FLT-29: pick one of my airline's flights (next departure first), then see
 * its seats per cabin, its paid bookings with passengers, and download the
 * passenger list as CSV. The choice lives in the URL (?flight=&page=).
 */
export default async function AirlineBookingsPage({
  searchParams,
}: PageProps<"/moderator/airline/bookings">) {
  const user = await requireUser(["airline_moderator"]);
  const airlineId = user.assignedProviderId;
  const params = await searchParams;
  const flightsPage = Math.max(1, Number(one(params.flights)) || 1);
  const page = Math.max(1, Number(one(params.page)) || 1);

  if (!airlineId) {
    return (
      <EmptyState
        livery
        title="No airline is linked to your account"
        description="Ask an admin to link your moderator account to its airline."
      />
    );
  }

  const api = await serverApi();
  const { data: flights } = await api.GET("/api/airlines/{id}/flights", {
    params: {
      path: { id: airlineId },
      query: { page: flightsPage, limit: 10 },
    },
  });
  const list = flights?.data ?? [];
  const chosenId = one(params.flight) || list[0]?._id || "";

  const bookingsRes = chosenId
    ? await api.GET("/api/flights/{id}/bookings", {
        params: { path: { id: chosenId }, query: { page, limit: 10 } },
      })
    : null;
  const bookings = bookingsRes?.data ?? null;
  const apiError =
    bookingsRes && !bookingsRes.response.ok
      ? new ApiError(bookingsRes.response.status, bookingsRes.error)
      : null;

  const href = (changes: {
    flight?: string;
    page?: number;
    flights?: number;
  }) => {
    const q = new URLSearchParams();
    const next = {
      flight: chosenId,
      page: 1,
      flights: flightsPage,
      ...changes,
    };
    if (next.flight) q.set("flight", next.flight);
    if (next.page > 1) q.set("page", String(next.page));
    if (next.flights > 1) q.set("flights", String(next.flights));
    return `/moderator/airline/bookings?${q}`;
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Bookings"
        description="Choose a flight to see its seats, its paid bookings and the passenger list. Holds waiting for payment are not shown."
      />

      {!list.length ? (
        <EmptyState
          icon={Plane}
          title="No flights yet"
          description="Bookings appear here once your airline has flights."
          action={
            <Button asChild>
              <Link href="/moderator/airline/flights">Add a flight</Link>
            </Button>
          }
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[300px_minmax(0,1fr)] lg:items-start">
          <nav aria-label="Flights" className="grid gap-2">
            <ul className="grid gap-2">
              {list.map((f) => {
                const on = f._id === chosenId;
                return (
                  <li key={f._id}>
                    <Link
                      // On phones the details sit under the whole list, so
                      // the link jumps to them (GEN-15).
                      href={`${href({ flight: f._id })}#flight-detail`}
                      aria-current={on ? "page" : undefined}
                      className={cn(
                        "grid gap-1 rounded-2xl border-2 bg-card px-4 py-3 text-card-foreground transition-colors duration-150 ease-out focus-visible:ring-4 focus-visible:ring-ring/50 focus-visible:outline-none",
                        on
                          ? "border-primary"
                          : "border-transparent hover:border-border",
                      )}
                    >
                      <span className="flex items-baseline justify-between gap-2">
                        <span className="font-heading text-lg font-extrabold">
                          {f.from.code} → {f.to.code}
                        </span>
                        <span className="font-mono text-xs font-semibold text-muted-foreground">
                          {f.flightNumber}
                        </span>
                      </span>
                      <span className="flex items-center justify-between gap-2 text-sm text-muted-foreground">
                        <span className="font-mono tabular-nums">
                          {localDate(f.departure.local)} ·{" "}
                          {localTime(f.departure.local)}
                        </span>
                        {f.status !== "Scheduled" && (
                          <Badge variant="secondary">{f.status}</Badge>
                        )}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
            {flights && flights.meta.totalPages > 1 && (
              <Pagination
                page={flights.meta.page}
                totalPages={flights.meta.totalPages}
                href={(p) => href({ flights: p, flight: "" })}
                label="Flight pages"
              />
            )}
          </nav>

          <section
            id="flight-detail"
            aria-label="The chosen flight"
            className="grid scroll-mt-24 gap-5"
          >
            {apiError && (
              <Alert variant="destructive">
                <AlertTitle>{apiError.message}</AlertTitle>
              </Alert>
            )}
            {bookings && (
              <>
                <header className="flex flex-wrap items-center justify-between gap-4 overflow-hidden rounded-[22px] chrome-scope bg-chrome px-6 py-5 text-chrome-foreground">
                  <div>
                    <p className="font-heading text-[clamp(1.6rem,3.6vw,2.4rem)] leading-none font-extrabold">
                      {bookings.flight.from} → {bookings.flight.to}
                    </p>
                    <p className="mt-1.5 font-semibold text-chrome-muted">
                      Flight {bookings.flight.flightNumber} ·{" "}
                      {bookings.flight.status}
                    </p>
                  </div>
                  <Button asChild>
                    <a
                      href={`/api/flights/${bookings.flight._id}/passengers/export`}
                      download
                    >
                      <Download /> Passenger list (CSV)
                    </a>
                  </Button>
                </header>

                <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  {bookings.seats.map((c) => {
                    const pct = (n: number) =>
                      c.totalSeats ? `${(n / c.totalSeats) * 100}%` : "0%";
                    return (
                      <li
                        key={c.category}
                        className="grid gap-2.5 rounded-[20px] border bg-card p-4 text-card-foreground"
                      >
                        <p className="flex items-baseline justify-between gap-2">
                          <span className="font-bold">{c.category}</span>
                          <span className="font-mono text-sm tabular-nums">
                            {c.remainingSeats}/{c.totalSeats} left
                          </span>
                        </p>
                        {/* Booked then held, out of all seats. */}
                        <span
                          aria-hidden
                          className="flex h-2.5 overflow-hidden rounded-full bg-muted"
                        >
                          <span
                            className="bg-primary"
                            style={{ width: pct(c.bookedSeats) }}
                          />
                          <span
                            className="bg-accent"
                            style={{ width: pct(c.heldSeats) }}
                          />
                        </span>
                        <p className="font-mono text-xs text-muted-foreground tabular-nums">
                          {c.bookedSeats} booked · {c.heldSeats} held
                        </p>
                      </li>
                    );
                  })}
                </ul>

                {bookings.data.length ? (
                  <div className="overflow-x-auto rounded-[20px] border bg-card text-card-foreground">
                    <table className="w-full min-w-[620px] text-sm">
                      <thead>
                        <tr className="border-b text-left">
                          {[
                            "Reference",
                            "Passengers",
                            "Cabin",
                            "Seats",
                            "Status",
                          ].map((h) => (
                            <th
                              key={h}
                              scope="col"
                              className="px-4 py-3 font-mono text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase"
                            >
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-dashed">
                        {bookings.data.map((b) => {
                          const s = BOOKING_STATUS[b.status] ?? {
                            label: b.status,
                            variant: "secondary" as const,
                          };
                          return (
                            <tr
                              key={b._id}
                              className="align-top transition-colors duration-150 hover:bg-muted/60"
                            >
                              <td className="px-4 py-3.5 font-mono font-semibold tabular-nums">
                                {b.reference}
                              </td>
                              <td className="px-4 py-3.5">
                                {b.passengers.map((p, i) => (
                                  <span key={i} className="block">
                                    {p.fullName}{" "}
                                    <span className="text-muted-foreground capitalize">
                                      {p.type}
                                    </span>
                                  </span>
                                ))}
                              </td>
                              <td className="px-4 py-3.5">{b.cabin}</td>
                              <td className="px-4 py-3.5 font-mono tabular-nums">
                                {b.seats}
                              </td>
                              <td className="px-4 py-3.5">
                                <Badge variant={s.variant}>{s.label}</Badge>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <EmptyState
                    icon={Ticket}
                    title="No paid bookings on this flight yet"
                  />
                )}
                <Pagination
                  page={bookings.meta.page}
                  totalPages={bookings.meta.totalPages}
                  href={(p) => href({ page: p })}
                  label="Booking pages"
                />
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
