import type { Metadata } from "next";
import Link from "next/link";
import { Plane, Search } from "lucide-react";

import { EmptyState } from "@/components/common/empty-state";
import { FormField } from "@/components/common/form-field";
import { PageHeader } from "@/components/common/page-header";
import { Pagination } from "@/components/common/pagination";
import {
  AirportOptions,
  FlightManager,
  NewFlightForm,
} from "@/components/moderator/flight-manager";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { serverApi } from "@/lib/api/server";
import { requireUser } from "@/lib/auth/session";
import { loadAirports } from "@/lib/flights/airports";
import { cn } from "@/lib/utils";

// Rendering: Dynamic SSR (session).
export const metadata: Metadata = { title: "Flights" };

const TABS = [
  { value: "Scheduled", label: "Scheduled" },
  { value: "Departed", label: "Departed" },
  { value: "Cancelled", label: "Cancelled" },
] as const;

const tile =
  "h-11 rounded-xl border-transparent bg-muted px-3 font-semibold shadow-none dark:bg-muted";

/**
 * FLT-03 to FLT-06: my airline's flights, next departure first, by status;
 * a new flight; and on each Scheduled flight its times, cabins, seats and
 * prices, or cancelling it.
 */
export default async function AirlineFlightsPage({
  searchParams,
}: PageProps<"/moderator/airline/flights">) {
  const user = await requireUser(["airline_moderator"]);
  const airlineId = user.assignedProviderId;
  const params = await searchParams;
  const status =
    TABS.find((t) => t.value === params.status)?.value ?? "Scheduled";
  const page = Math.max(1, Number(params.page) || 1);
  // F20: find one flight among many. Only well-formed values reach the API.
  const pick = (key: string, ok: RegExp) => {
    const v = params[key];
    const value = typeof v === "string" ? v.trim().toUpperCase() : "";
    return ok.test(value) ? value : undefined;
  };
  const filters = {
    number: pick("number", /^[A-Z0-9]{1,7}$/),
    from: pick("from", /^[A-Z]{3}$/),
    to: pick("to", /^[A-Z]{3}$/),
    date: pick("date", /^\d{4}-\d{2}-\d{2}$/),
  };
  const filtered = Object.values(filters).some(Boolean);
  const listHref = (p: number, s: string = status) => {
    const q = new URLSearchParams({ status: s });
    for (const [k, v] of Object.entries(filters)) if (v) q.set(k, v);
    if (p > 1) q.set("page", String(p));
    return `/moderator/airline/flights?${q}`;
  };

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
  const [{ data }, airports] = await Promise.all([
    api.GET("/api/airlines/{id}/flights", {
      params: {
        path: { id: airlineId },
        query: { status, page, limit: 10, ...filters },
      },
    }),
    loadAirports(),
  ]);
  const flights = data?.data ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Flights"
        description="Times are in each airport's local time. A flight needs at least one cabin before travellers can book it."
      />
      <AirportOptions airports={airports} />
      <NewFlightForm />

      <nav
        aria-label="Flight status"
        className="flex w-fit gap-1 rounded-xl bg-muted p-1"
      >
        {TABS.map((t) => (
          <Link
            key={t.value}
            href={listHref(1, t.value)}
            aria-current={status === t.value ? "page" : undefined}
            className={cn(
              "rounded-lg px-4 py-2 text-sm font-bold transition-colors duration-150 ease-out focus-visible:ring-4 focus-visible:ring-ring/50 focus-visible:outline-none",
              status === t.value
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {t.label}
          </Link>
        ))}
      </nav>

      <form
        method="get"
        aria-label="Find a flight"
        className="grid grid-cols-2 gap-x-3 gap-y-4 rounded-[20px] border bg-card p-4 sm:p-5 lg:grid-cols-[1fr_1fr_1fr_1fr_auto_auto] lg:items-end lg:gap-4"
      >
        <input type="hidden" name="status" value={status} />
        <FormField label="Flight number" htmlFor="f-number">
          <Input
            id="f-number"
            name="number"
            defaultValue={filters.number}
            placeholder="e.g. NP1"
            maxLength={7}
            autoCapitalize="characters"
            className={`${tile} font-mono uppercase`}
          />
        </FormField>
        <FormField label="Departure date" htmlFor="f-date">
          <Input
            id="f-date"
            name="date"
            type="date"
            defaultValue={filters.date}
            className={tile}
          />
        </FormField>
        <FormField label="From" htmlFor="f-from">
          <Input
            id="f-from"
            name="from"
            list="airport-codes"
            defaultValue={filters.from}
            placeholder="CAI"
            maxLength={3}
            autoCapitalize="characters"
            className={`${tile} font-mono uppercase`}
          />
        </FormField>
        <FormField label="To" htmlFor="f-to">
          <Input
            id="f-to"
            name="to"
            list="airport-codes"
            defaultValue={filters.to}
            placeholder="DXB"
            maxLength={3}
            autoCapitalize="characters"
            className={`${tile} font-mono uppercase`}
          />
        </FormField>
        <Button type="submit" className="h-11 rounded-xl px-5 font-bold">
          <Search /> Find
        </Button>
        {filtered && (
          <Button variant="ghost" asChild className="h-11">
            <Link href={`/moderator/airline/flights?status=${status}`}>
              Clear
            </Link>
          </Button>
        )}
      </form>

      {filtered && data && (
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {data.meta.total} {status.toLowerCase()} flight
          {data.meta.total === 1 ? "" : "s"} match.
        </p>
      )}

      {flights.length ? (
        <ul className="grid gap-4">
          {flights.map((f) => (
            <li key={f._id}>
              <FlightManager flight={f} />
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          icon={Plane}
          title={
            filtered
              ? `No ${status.toLowerCase()} flights match`
              : `No ${status.toLowerCase()} flights`
          }
          description={
            filtered
              ? "Try another number, route or date, or clear the filters."
              : status === "Scheduled"
                ? "Create your first flight above."
                : undefined
          }
        />
      )}
      {data && (
        <Pagination
          page={data.meta.page}
          totalPages={data.meta.totalPages}
          href={(p) => listHref(p)}
        />
      )}
    </div>
  );
}
