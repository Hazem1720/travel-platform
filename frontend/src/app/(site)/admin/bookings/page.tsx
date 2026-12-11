import type { Metadata } from "next";
import Link from "next/link";
import { BedDouble, Plane, Ticket } from "lucide-react";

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
import { stayDate } from "@/lib/hotels/search";
import { formatCents } from "@/lib/money";

// Rendering: Dynamic SSR (session).
export const metadata: Metadata = { title: "All bookings" };

const tile =
  "h-11 rounded-xl border-transparent bg-muted px-4 font-semibold shadow-none dark:bg-muted";
const STATUSES = [
  "PendingPayment",
  "Confirmed",
  "Completed",
  "Expired",
  "Cancelled",
] as const;

function one(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v)?.trim() ?? "";
}

/**
 * ACC-17: every flight and hotel booking, read-only: reference, traveller,
 * provider, what and when, amount and status. Filter by type, status and a
 * date range.
 */
export default async function AdminBookingsPage({
  searchParams,
}: PageProps<"/admin/bookings">) {
  await requireUser(["admin"]);
  const params = await searchParams;
  const type =
    one(params.type) === "flight" || one(params.type) === "hotel"
      ? (one(params.type) as "flight" | "hotel")
      : undefined;
  const status = (STATUSES as readonly string[]).includes(one(params.status))
    ? (one(params.status) as (typeof STATUSES)[number])
    : undefined;
  const from = one(params.from);
  const to = one(params.to);
  const page = Math.max(1, Number(one(params.page)) || 1);

  const api = await serverApi();
  const { data, error, response } = await api.GET("/api/admin/bookings", {
    params: {
      query: {
        type,
        status,
        from: from || undefined,
        to: to || undefined,
        page,
        limit: 10,
      },
    },
  });
  const apiError = response.ok ? null : new ApiError(response.status, error);
  const filtered = Boolean(type || status || from || to);
  const href = (p: number) => {
    const q = new URLSearchParams();
    if (type) q.set("type", type);
    if (status) q.set("status", status);
    if (from) q.set("from", from);
    if (to) q.set("to", to);
    if (p > 1) q.set("page", String(p));
    const s = q.toString();
    return `/admin/bookings${s ? `?${s}` : ""}`;
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="All bookings"
        description="Every flight and hotel booking on the platform, newest first. Read only: travellers and providers change their own."
      />

      <form
        method="get"
        className="grid grid-cols-2 gap-x-3 gap-y-4 rounded-[20px] border bg-card p-4 sm:p-5 lg:grid-cols-[1fr_1fr_1fr_1fr_auto_auto] lg:items-end lg:gap-4"
      >
        <FormField label="Type" htmlFor="type">
          <NativeSelect
            id="type"
            name="type"
            defaultValue={type ?? ""}
            className={tile}
          >
            <option value="">Flights and hotels</option>
            <option value="flight">Flights</option>
            <option value="hotel">Hotels</option>
          </NativeSelect>
        </FormField>
        <FormField label="Status" htmlFor="status">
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
        <FormField label="Travel from" htmlFor="from">
          <Input
            id="from"
            name="from"
            type="date"
            defaultValue={from}
            className={tile}
          />
        </FormField>
        <FormField label="Travel to" htmlFor="to">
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
            <Link href="/admin/bookings">Clear</Link>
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
          <section aria-label="Bookings" className="space-y-4">
            <p className="text-sm text-muted-foreground">
              {data.meta.total} booking{data.meta.total === 1 ? "" : "s"}
              {filtered ? " match" : ""}.
            </p>
            {/* F25: on phones each booking is a card, so Amount and Status are never off screen. */}
            <ul className="grid grid-cols-[minmax(0,1fr)] gap-3 md:hidden">
              {data.data.map((b) => {
                const s = BOOKING_STATUS[b.status] ?? {
                  label: b.status,
                  variant: "secondary" as const,
                };
                const Icon = b.type === "flight" ? Plane : BedDouble;
                return (
                  <li
                    key={b._id}
                    className="grid min-w-0 gap-2 rounded-[20px] border bg-card p-4 text-sm text-card-foreground"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="flex min-w-0 items-center gap-2">
                        <Icon
                          className="size-4 shrink-0 text-primary"
                          aria-label={b.type === "flight" ? "Flight" : "Hotel"}
                        />
                        <span className="truncate font-mono font-semibold tabular-nums">
                          {b.reference ?? "Not paid"}
                        </span>
                      </span>
                      <Badge variant={s.variant}>{s.label}</Badge>
                    </div>
                    <div>
                      <span className="block font-semibold">
                        {b.provider.name}
                      </span>
                      <span className="block">{b.summary}</span>
                      <span className="font-mono text-xs text-muted-foreground tabular-nums">
                        {stayDate(b.startDate.slice(0, 10))}
                        {b.endDate.slice(0, 10) !== b.startDate.slice(0, 10) &&
                          ` to ${stayDate(b.endDate.slice(0, 10))}`}
                      </span>
                    </div>
                    <div className="flex items-end justify-between gap-3 border-t border-dashed pt-2">
                      <span className="min-w-0">
                        <span className="block truncate font-semibold">
                          {b.user.name}
                        </span>
                        <span className="block truncate text-muted-foreground">
                          {b.user.email}
                        </span>
                      </span>
                      <span className="font-mono text-base font-semibold tabular-nums">
                        {formatCents(b.amount)}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
            <div className="hidden overflow-x-auto rounded-[20px] border bg-card text-card-foreground md:block">
              <table className="w-full min-w-[720px] text-sm">
                <thead>
                  <tr className="border-b text-left">
                    {[
                      "Reference",
                      "Traveller",
                      "Provider",
                      "What and when",
                      "Amount",
                      "Status",
                    ].map((h) => (
                      <th
                        key={h}
                        scope="col"
                        className={`px-4 py-3 font-mono text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase ${h === "Amount" ? "text-right" : ""}`}
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-dashed">
                  {data.data.map((b) => {
                    const s = BOOKING_STATUS[b.status] ?? {
                      label: b.status,
                      variant: "secondary" as const,
                    };
                    const Icon = b.type === "flight" ? Plane : BedDouble;
                    return (
                      <tr
                        key={b._id}
                        className="align-top transition-colors duration-150 hover:bg-muted/60"
                      >
                        <td className="px-4 py-3.5">
                          <span className="flex items-center gap-2">
                            <Icon
                              className="size-4 shrink-0 text-primary"
                              aria-label={
                                b.type === "flight" ? "Flight" : "Hotel"
                              }
                            />
                            <span className="font-mono font-semibold tabular-nums">
                              {b.reference ?? "Not paid"}
                            </span>
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          <span className="block font-semibold">
                            {b.user.name}
                          </span>
                          <span className="text-muted-foreground">
                            {b.user.email}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 font-semibold">
                          {b.provider.name}
                        </td>
                        <td className="px-4 py-3.5">
                          <span className="block">{b.summary}</span>
                          <span className="font-mono text-xs text-muted-foreground tabular-nums">
                            {stayDate(b.startDate.slice(0, 10))}
                            {b.endDate.slice(0, 10) !==
                              b.startDate.slice(0, 10) &&
                              ` to ${stayDate(b.endDate.slice(0, 10))}`}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono font-semibold tabular-nums">
                          {formatCents(b.amount)}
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
            icon={Ticket}
            title={filtered ? "No bookings match" : "No bookings yet"}
            description={
              filtered ? "Try another type, status or dates." : undefined
            }
          />
        ))}
    </div>
  );
}
