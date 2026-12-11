import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Clock, NotebookPen, Wallet } from "lucide-react";

import { EmptyState } from "@/components/common/empty-state";
import { CloneButton } from "@/components/itineraries/clone-button";
import { ReportButton } from "@/components/reports/report-button";
import { Button } from "@/components/ui/button";
import { publicApi } from "@/lib/api/server";
import { destinationByCity } from "@/lib/destinations";
import {
  CATEGORY_LABELS,
  cityName,
  tripCode,
  totalsText,
  tripDate,
  type BudgetCategory,
  type Day,
  type PublicTrip,
} from "@/lib/itineraries/public";
import { formatAmount } from "@/lib/money";

// Rendering: ISR: public itineraries only; private ones are under /my/itineraries/[id].
// Generated on the first visit, then served from the cache and regenerated in
// the background at most every 5 minutes. Nothing is prerendered at build
// time, so `next build` never needs the backend. Fetched with publicApi (no
// cookies) so the page can be cached; copying and reporting are client
// components that read the session in the browser.
export const revalidate = 300;
export function generateStaticParams() {
  return [];
}

const label =
  "font-mono text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase";

async function loadTrip(id: string): Promise<PublicTrip | null> {
  const { data, response } = await publicApi.GET(
    "/api/itineraries/public/{id}",
    { params: { path: { id } } },
  );
  return response.ok && data ? (data as unknown as PublicTrip) : null;
}

export async function generateMetadata({
  params,
}: PageProps<"/itineraries/[id]">): Promise<Metadata> {
  const trip = await loadTrip((await params).id);
  return { title: trip?.title ?? "Trip" };
}

/**
 * ITN-21: one shared trip, read-only: the author, every day with its
 * activities, and the budget, then copy it (registered travellers) or
 * report it (GEN-09).
 */
export default async function ItineraryPage({
  params,
}: PageProps<"/itineraries/[id]">) {
  const { id } = await params;
  const trip = await loadTrip(id);
  if (!trip) notFound();

  const days = [...trip.days].sort((a, b) => a.number - b.number);
  const dayTotals = new Map(
    trip.budget.byDay.map((d) => [d.dayId, d.total] as const),
  );
  const categories = (Object.keys(CATEGORY_LABELS) as BudgetCategory[]).filter(
    (c) => Object.values(trip.budget.byCategory[c] ?? {}).some((n) => n > 0),
  );

  return (
    <div className="space-y-8">
      <Button variant="ghost" size="sm" asChild className="-ml-2">
        <Link href="/itineraries">
          <ArrowLeft /> Shared trips
        </Link>
      </Button>

      {/* The trip on the teal livery band, like the route banner. */}
      <header className="overflow-hidden rounded-[22px] chrome-scope bg-chrome text-chrome-foreground">
        <div className="grid gap-6 px-6 pt-7 pb-8 sm:px-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
          <div className="space-y-4">
            <h1 className="max-w-3xl text-[clamp(2rem,4vw,3.2rem)] leading-[1.04] font-extrabold text-balance">
              {trip.title}
            </h1>
            {/* The trip's code is a mustard tag beside the facts, so the
                title stays the one big line. */}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <span className="rounded-md bg-accent px-2.5 py-1.5 font-heading text-sm leading-none font-extrabold tracking-[0.04em] text-accent-foreground">
                <span className="sr-only">Countries </span>
                {tripCode(trip.countries)}
              </span>
              <p className="text-chrome-muted">
                By{" "}
                <span className="font-semibold text-chrome-foreground">
                  {trip.author.name}
                </span>{" "}
                ·{" "}
                <span className="font-mono text-sm whitespace-nowrap tabular-nums">
                  {days.length} day{days.length === 1 ? "" : "s"}
                </span>{" "}
                · from{" "}
                <span className="font-mono text-sm whitespace-nowrap tabular-nums">
                  {tripDate(trip.startDate)}
                </span>
                {trip.clonedFrom && (
                  <>
                    {" "}
                    · based on a trip by{" "}
                    <span className="font-semibold text-chrome-foreground">
                      {trip.clonedFrom.authorName}
                    </span>
                  </>
                )}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <CloneButton itineraryId={trip._id} ownerId={trip.ownerId} />
            <ReportButton targetType="itinerary" targetId={trip._id} />
          </div>
        </div>
        <div aria-hidden className="h-2.5 livery-band" />
      </header>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
        <section aria-labelledby="days-title" className="space-y-4">
          <h2
            id="days-title"
            className="text-[clamp(1.5rem,2.6vw,2rem)] font-extrabold"
          >
            Day by day
          </h2>
          {days.length ? (
            <ol className="grid gap-4">
              {days.map((day) => (
                <li key={day._id}>
                  <DayTicket day={day} total={dayTotals.get(day._id) ?? {}} />
                </li>
              ))}
            </ol>
          ) : (
            <EmptyState title="No days planned yet" />
          )}
        </section>

        <aside className="grid gap-6 lg:sticky lg:top-24">
          <section
            aria-labelledby="budget-title"
            className="grid gap-4 rounded-[22px] bg-accent p-6 text-accent-foreground"
          >
            <h2 id="budget-title" className="sr-only">
              Budget
            </h2>
            <div>
              <p className="font-mono text-[11px] font-semibold tracking-[0.12em] uppercase opacity-70">
                Budget for the trip
              </p>
              <p className="mt-1 font-heading text-[1.6rem] leading-tight font-extrabold break-words">
                {totalsText(trip.budget.total)}
              </p>
              <p className="mt-1 text-sm font-semibold opacity-80">
                In the currencies the author entered.
              </p>
            </div>
            {categories.length > 0 && (
              <ul className="grid gap-2 border-t-[2.5px] border-dashed border-current/30 pt-4 text-sm">
                {categories.map((c) => (
                  <li key={c} className="flex justify-between gap-3">
                    <span className="font-semibold">{CATEGORY_LABELS[c]}</span>
                    <span className="text-right font-mono tabular-nums">
                      {totalsText(trip.budget.byCategory[c])}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {trip.cityGroups.length > 0 && (
            <section
              aria-labelledby="cities-title"
              className="rounded-[20px] border bg-card p-5 text-card-foreground"
            >
              <h2
                id="cities-title"
                className="font-sans text-lg font-bold tracking-normal"
              >
                Cities
              </h2>
              <ul className="mt-3 divide-y divide-dashed text-sm">
                {trip.cityGroups.map((g) => (
                  <li
                    key={`${g.cityId}-${g.fromDay}`}
                    className="flex items-center justify-between gap-3 py-2.5"
                  >
                    <span className="flex items-baseline gap-2">
                      <b className="font-heading text-base font-extrabold">
                        {destinationByCity(g.cityId)?.code ?? ""}
                      </b>
                      <span className="font-semibold">
                        {cityName(g.cityId)}
                      </span>
                    </span>
                    <span className="font-mono text-xs text-muted-foreground tabular-nums">
                      {g.fromDay === g.toDay
                        ? `Day ${g.fromDay}`
                        : `Days ${g.fromDay}–${g.toDay}`}
                    </span>
                  </li>
                ))}
              </ul>
              {trip.transportCosts.length > 0 && (
                <>
                  <h3 className={`${label} mt-5`}>Between cities</h3>
                  <ul className="mt-2 grid gap-1.5 text-sm">
                    {trip.transportCosts.map((t) => (
                      <li key={t._id} className="flex justify-between gap-3">
                        <span>
                          {cityName(t.fromCityId)} to {cityName(t.toCityId)},{" "}
                          {t.mode}
                        </span>
                        <span className="font-mono tabular-nums">
                          {formatAmount(t.amount, t.currency)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}

/**
 * One day as a ticket: the day number and city on a teal stub, the
 * activities in time order on the paper, the day's budget under a dashed
 * rule.
 */
function DayTicket({
  day,
  total,
}: {
  day: Day;
  total: Record<string, number>;
}) {
  const place = destinationByCity(day.cityId);
  const activities = [...day.activities].sort((a, b) =>
    (a.time ?? "99").localeCompare(b.time ?? "99"),
  );
  return (
    <article className="grid overflow-hidden rounded-[22px] bg-card text-card-foreground shadow-[0_18px_30px_-26px_color-mix(in_oklch,var(--shadow-ink),transparent_35%)] sm:grid-cols-[150px_minmax(0,1fr)] dark:ring-1 dark:ring-border">
      <div className="relative grid content-start gap-1 bg-chrome px-5 py-5 text-chrome-foreground sm:ticket-notch sm:[--notch-x:100%]">
        <p className="font-mono text-[11px] font-semibold tracking-[0.12em] text-chrome-muted uppercase">
          Day {day.number}
        </p>
        <p className="font-heading text-3xl leading-none font-extrabold text-accent">
          {place?.code ?? cityName(day.cityId).slice(0, 3).toUpperCase()}
        </p>
        <p className="font-semibold">{cityName(day.cityId)}</p>
        <p className="font-mono text-xs text-chrome-muted tabular-nums">
          {tripDate(day.date)}
        </p>
      </div>

      <div className="grid content-start">
        {activities.length ? (
          <ul className="divide-y divide-dashed px-5">
            {activities.map((a) => (
              <li
                key={a._id}
                className="grid grid-cols-[3.5rem_minmax(0,1fr)_auto] items-baseline gap-3 py-3.5"
              >
                <span className="font-mono text-sm font-semibold text-primary tabular-nums">
                  {a.time ?? "--:--"}
                </span>
                <span className="min-w-0">
                  <span className="block font-bold">{a.name}</span>
                  {a.description && (
                    <span className="block text-sm text-pretty text-muted-foreground">
                      {a.description}
                    </span>
                  )}
                </span>
                <span
                  className={`font-mono text-sm tabular-nums ${a.cost?.amount ? "" : "text-muted-foreground"}`}
                >
                  {a.cost ? formatAmount(a.cost.amount, a.cost.currency) : ""}
                </span>
                {a.images.length > 0 && (
                  <span className="col-span-3 flex gap-2 overflow-x-auto pl-[calc(3.5rem+0.75rem)]">
                    {a.images.map((src) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        key={src}
                        src={src}
                        alt=""
                        loading="lazy"
                        className="aspect-[4/3] h-20 shrink-0 rounded-lg object-cover"
                      />
                    ))}
                  </span>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="flex items-center gap-2 px-5 py-4 text-sm text-muted-foreground">
            <Clock className="size-4" aria-hidden /> A free day, nothing
            planned.
          </p>
        )}

        {day.notes && (
          <p className="mx-5 mb-4 flex gap-2 rounded-xl bg-secondary px-3 py-2.5 text-sm text-secondary-foreground">
            <NotebookPen className="mt-0.5 size-4 shrink-0" aria-hidden />
            {day.notes}
          </p>
        )}

        {day.budgets.length > 0 && (
          <div className="mt-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-dashed bg-muted px-5 py-3 text-sm">
            <span className="flex flex-wrap gap-x-3 text-muted-foreground">
              {day.budgets.map((b) => (
                <span key={b._id}>
                  {CATEGORY_LABELS[b.category]}{" "}
                  <span className="font-mono text-foreground tabular-nums">
                    {formatAmount(b.amount, b.currency)}
                  </span>
                </span>
              ))}
            </span>
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <Wallet className="size-3.5 text-primary" aria-hidden />
              Day budget{" "}
              <span className="font-mono font-bold text-foreground tabular-nums">
                {totalsText(total)}
              </span>
            </span>
          </div>
        )}
      </div>
    </article>
  );
}
