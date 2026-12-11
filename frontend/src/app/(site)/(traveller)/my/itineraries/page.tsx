import type { Metadata } from "next";
import { Map as MapIcon, Plus } from "lucide-react";

import { EmptyState } from "@/components/common/empty-state";
import { PageHeader } from "@/components/common/page-header";
import { Pagination } from "@/components/common/pagination";
import { TripCard } from "@/components/itineraries/trip-card";
import { TripDetailsForm } from "@/components/itineraries/trip-details-form";
import { serverApi } from "@/lib/api/server";
import { requireUser } from "@/lib/auth/session";
import { loadPlaces } from "@/lib/hotels/places";
import { initials, tripCode, tripDate } from "@/lib/itineraries/public";

// Rendering: Dynamic SSR (session).
export const metadata: Metadata = { title: "My trips" };

/**
 * ITN-01 / ITN-03: my trips, most recently updated first, and a new one.
 * The new-trip form folds under a native <details>, open when there are no
 * trips yet.
 */
export default async function MyItinerariesPage({
  searchParams,
}: PageProps<"/my/itineraries">) {
  const user = await requireUser(["user"]);
  const params = await searchParams;
  const page = Math.max(1, Number(params.page) || 1);
  const api = await serverApi();
  const [{ data: list }, places] = await Promise.all([
    api.GET("/api/itineraries", {
      params: { query: { page, limit: 9, sort: "updatedAt:desc" } },
    }),
    loadPlaces(),
  ]);
  const countries = places.map((c) => ({ code: c.code, name: c.name }));
  const names = new Map(countries.map((c) => [c.code, c.name]));
  const today = new Date().toISOString().slice(0, 10);
  const empty = !list?.data.length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="My trips"
        description="Plan day by day with a budget in your currency. Share a trip by making it public."
      />

      <details
        open={empty}
        className="group rounded-[20px] border bg-card text-card-foreground open:pb-6"
      >
        <summary className="flex cursor-pointer list-none items-center gap-3 rounded-[20px] px-5 py-4 font-bold outline-none focus-visible:ring-4 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
          <span className="grid size-9 place-items-center rounded-full bg-accent text-accent-foreground transition-transform duration-200 ease-out group-open:rotate-45 motion-reduce:transition-none">
            <Plus className="size-5" aria-hidden />
          </span>
          Plan a new trip
        </summary>
        <div className="border-t border-dashed px-5 pt-5">
          <TripDetailsForm countries={countries} today={today} />
        </div>
      </details>

      {empty ? (
        <EmptyState
          icon={MapIcon}
          title="No trips yet"
          description="Give your trip a title, its countries and a start date above, then add the days."
        />
      ) : (
        <section aria-label="My trips" className="space-y-5">
          <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {list!.data.map((trip, i) => (
              <li key={trip._id}>
                <TripCard
                  href={`/my/itineraries/${trip._id}`}
                  route={tripCode(trip.countries)}
                  days={trip.dayCount}
                  title={trip.title}
                  line={`${trip.countries.map((c) => names.get(c) ?? c).join(", ")} · from ${tripDate(trip.startDate)}`}
                  author="You"
                  initials={initials(user.name)}
                  figure={trip.visibility}
                  tone={i}
                />
              </li>
            ))}
          </ul>
          <Pagination
            page={list!.meta.page}
            totalPages={list!.meta.totalPages}
            href={(p) => `/my/itineraries${p > 1 ? `?page=${p}` : ""}`}
          />
        </section>
      )}
    </div>
  );
}
