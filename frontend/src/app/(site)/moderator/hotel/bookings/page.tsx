import type { Metadata } from "next";
import Link from "next/link";
import { ClipboardList } from "lucide-react";

import { EmptyState } from "@/components/common/empty-state";
import { FormField } from "@/components/common/form-field";
import { NativeSelect } from "@/components/common/native-select";
import { PageHeader } from "@/components/common/page-header";
import { Pagination } from "@/components/common/pagination";
import { Alert, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ApiError } from "@/lib/api/errors";
import { serverApi } from "@/lib/api/server";
import { requireUser } from "@/lib/auth/session";
import { BOOKING_STATUS } from "@/lib/bookings/status";
import { plural, stayDate } from "@/lib/hotels/search";
import { formatCents } from "@/lib/money";

// Rendering: Dynamic SSR (session).
export const metadata: Metadata = { title: "Reservations" };

const tile =
  "h-11 rounded-xl border-transparent bg-muted px-4 font-semibold shadow-none dark:bg-muted";
const STATUSES = ["Confirmed", "Completed", "Cancelled"] as const;

function one(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v)?.trim() ?? "";
}

/**
 * HTL-22: my hotel's paid reservations by check-in date: reference, guest,
 * stay, rooms, guests, total and status. Filter by status and by a date
 * range (stays with a night in it). Unpaid holds are not listed.
 */
export default async function ReservationsPage({
  searchParams,
}: PageProps<"/moderator/hotel/bookings">) {
  const user = await requireUser(["hotel_moderator"]);
  const hotelId = user.assignedProviderId;
  const params = await searchParams;
  const status = (STATUSES as readonly string[]).includes(one(params.status))
    ? (one(params.status) as (typeof STATUSES)[number])
    : undefined;
  const from = one(params.from);
  const to = one(params.to);
  const page = Math.max(1, Number(one(params.page)) || 1);

  if (!hotelId) {
    return (
      <EmptyState
        livery
        title="No hotel is linked to your account"
        description="Ask an admin to link your moderator account to its hotel."
      />
    );
  }

  const api = await serverApi();
  const { data, error, response } = await api.GET(
    "/api/hotels/{id}/reservations",
    {
      params: {
        path: { id: hotelId },
        query: {
          status,
          from: from || undefined,
          to: to || undefined,
          page,
        },
      },
    },
  );
  const apiError = response.ok ? null : new ApiError(response.status, error);
  const filtered = Boolean(status || from || to);
  const href = (p: number) => {
    const q = new URLSearchParams();
    if (status) q.set("status", status);
    if (from) q.set("from", from);
    if (to) q.set("to", to);
    if (p > 1) q.set("page", String(p));
    const s = q.toString();
    return `/moderator/hotel/bookings${s ? `?${s}` : ""}`;
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reservations"
        description="Paid stays at your hotel, by check-in date. Holds waiting for payment are not shown."
      />

      <form
        method="get"
        className="grid grid-cols-2 gap-x-3 gap-y-4 rounded-[20px] border bg-card p-4 sm:p-5 lg:grid-cols-[1fr_1fr_1fr_auto_auto] lg:items-end lg:gap-4"
      >
        <FormField
          label="Status"
          htmlFor="status"
          className="col-span-2 lg:col-span-1"
        >
          <NativeSelect
            id="status"
            name="status"
            defaultValue={status ?? ""}
            className={tile}
          >
            <option value="">All statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {BOOKING_STATUS[s].label}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField label="Staying from" htmlFor="from">
          <Input
            id="from"
            name="from"
            type="date"
            defaultValue={from}
            className={tile}
          />
        </FormField>
        <FormField label="Staying to" htmlFor="to">
          <Input
            id="to"
            name="to"
            type="date"
            defaultValue={to}
            min={from || undefined}
            className={tile}
          />
        </FormField>
        <Button type="submit" className="h-11 rounded-xl px-5 font-bold">
          Show
        </Button>
        {filtered && (
          <Button variant="ghost" asChild className="h-11">
            <Link href="/moderator/hotel/bookings">Clear</Link>
          </Button>
        )}
      </form>

      {apiError && (
        <Alert variant="destructive">
          <AlertTitle>{apiError.message}</AlertTitle>
        </Alert>
      )}

      {data &&
        (data.data.length ? (
          <section aria-label="Reservations" className="space-y-4">
            <p className="text-sm text-muted-foreground">
              {plural(data.meta.total, "reservation")}
              {filtered ? " match" : ""}.
            </p>
            {/* The table scrolls sideways on its own on a phone. */}
            <div className="overflow-x-auto rounded-[20px] border bg-card text-card-foreground">
              <table className="w-full min-w-[760px] text-sm">
                <thead>
                  <tr className="border-b text-left">
                    {[
                      "Reference",
                      "Guest",
                      "Stay",
                      "Rooms",
                      "Guests",
                      "Total",
                      "Status",
                    ].map((h) => (
                      <th
                        key={h}
                        scope="col"
                        className={`px-4 py-3 font-mono text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase ${h === "Total" ? "text-right" : ""}`}
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-dashed">
                  {data.data.map((r) => {
                    const s = BOOKING_STATUS[r.status] ?? {
                      label: r.status,
                      variant: "secondary" as const,
                    };
                    return (
                      <tr
                        key={r._id}
                        className="align-top transition-colors duration-150 hover:bg-muted/60"
                      >
                        <td className="px-4 py-3.5 font-mono font-semibold tabular-nums">
                          {r.reference}
                        </td>
                        <td className="px-4 py-3.5">
                          <span className="block font-semibold">
                            {r.guest.name}
                          </span>
                          <a
                            href={`mailto:${r.guest.email}`}
                            className="text-muted-foreground hover:text-foreground hover:underline"
                          >
                            {r.guest.email}
                          </a>
                        </td>
                        <td className="px-4 py-3.5">
                          <span className="block font-semibold">
                            {stayDate(r.checkIn)} to {stayDate(r.checkOut)}
                          </span>
                          <span className="font-mono text-xs text-muted-foreground">
                            {plural(r.nights, "night")}
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          {r.rooms.map((room) => (
                            <span key={room.name} className="block">
                              {room.name}{" "}
                              <span className="text-muted-foreground">
                                {room.type}
                              </span>
                            </span>
                          ))}
                        </td>
                        <td className="px-4 py-3.5 tabular-nums">
                          {plural(r.guests.adults, "adult")}
                          {r.guests.children > 0 && (
                            <span className="block text-muted-foreground">
                              {r.guests.children === 1
                                ? "1 child"
                                : `${r.guests.children} children`}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono font-semibold tabular-nums">
                          {formatCents(r.totalAmount)}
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
            <Pagination
              page={data.meta.page}
              totalPages={data.meta.totalPages}
              href={href}
            />
          </section>
        ) : (
          <EmptyState
            icon={ClipboardList}
            title={filtered ? "No reservations match" : "No reservations yet"}
            description={
              filtered
                ? "Try another status or a wider date range."
                : "Paid stays appear here as soon as guests book."
            }
          />
        ))}
    </div>
  );
}
