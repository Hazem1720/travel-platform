import type { Metadata } from "next";
import Link from "next/link";
import { Plane } from "lucide-react";

import { EmptyState } from "@/components/common/empty-state";
import { PageHeader } from "@/components/common/page-header";
import { Pagination } from "@/components/common/pagination";
import {
  AirportOptions,
  FlightManager,
  NewFlightForm,
} from "@/components/moderator/flight-manager";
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
      params: { path: { id: airlineId }, query: { status, page, limit: 10 } },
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
            href={`/moderator/airline/flights?status=${t.value}`}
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
          title={`No ${status.toLowerCase()} flights`}
          description={
            status === "Scheduled"
              ? "Create your first flight above."
              : undefined
          }
        />
      )}
      {data && (
        <Pagination
          page={data.meta.page}
          totalPages={data.meta.totalPages}
          href={(p) =>
            `/moderator/airline/flights?status=${status}${p > 1 ? `&page=${p}` : ""}`
          }
        />
      )}
    </div>
  );
}
