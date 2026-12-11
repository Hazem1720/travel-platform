import type { Metadata } from "next";
import Link from "next/link";
import { Flag, Ticket, Users } from "lucide-react";

import { ProviderOnboarding } from "@/components/admin/provider-onboarding";
import { FormField } from "@/components/common/form-field";
import { PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { serverApi } from "@/lib/api/server";
import type { Paginated } from "@/lib/api/types";
import { requireUser } from "@/lib/auth/session";
import { loadPlaces } from "@/lib/hotels/places";
import { stayDate } from "@/lib/hotels/search";
import { formatCents } from "@/lib/money";
import { FIELD_TILE } from "@/lib/field-styles";

// Rendering: Dynamic SSR (session).
export const metadata: Metadata = { title: "Admin dashboard" };

type Stats = {
  providerId: string;
  name: string;
  code?: string;
  bookings: number;
  cancelled: number;
  grossRevenue: number;
  refunded: number;
  revenue: number;
};

type Analytics = {
  from: string;
  to: string;
  currency: string;
  totals: Omit<Stats, "providerId" | "name" | "code">;
  airlines: Stats[];
  hotels: Stats[];
};

function one(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v)?.trim() ?? "";
}

/**
 * The admin's home: what bookings earned per airline and hotel over a
 * period (BON-01), shortcuts to users, bookings and open reports (ACC-14,
 * ACC-17, GEN-10), and adding a hotel or airline with its moderator
 * (HTL-01, FLT-01, ACC-13).
 */
type Provider = { providerId: string; name: string; active: boolean };

// GET /api/admin/providers is paged at 10 (GEN-05); the moderator form needs
// them all, so every page is loaded (at most 30).
async function allProviders(
  api: Awaited<ReturnType<typeof serverApi>>,
  type: "hotel" | "airline",
): Promise<Provider[]> {
  const load = async (page: number) =>
    (
      await api.GET("/api/admin/providers", {
        params: { query: { type, page, limit: 10 } },
      })
    ).data as unknown as Paginated<Provider> | undefined;
  const first = await load(1);
  if (!first) return [];
  const pages = Math.min(first.meta.totalPages, 30);
  const rest = await Promise.all(
    Array.from({ length: pages - 1 }, (_, i) => load(i + 2)),
  );
  return [first, ...rest].flatMap((r) => r?.data ?? []);
}

export default async function AdminDashboardPage({
  searchParams,
}: PageProps<"/admin">) {
  await requireUser(["admin"]);
  const params = await searchParams;
  const from = one(params.from);
  const to = one(params.to);

  const api = await serverApi();
  const [analyticsRes, reportsRes, places, providersRes] = await Promise.all([
    api.GET("/api/admin/analytics", {
      params: { query: { from: from || undefined, to: to || undefined } },
    }),
    api.GET("/api/admin/reports", { params: { query: { page: 1, limit: 1 } } }),
    loadPlaces(),
    // ACC-13: every hotel and airline for the moderator form, not only the
    // ones with bookings in the analytics period.
    Promise.all([allProviders(api, "hotel"), allProviders(api, "airline")]),
  ]);
  const stats = analyticsRes.response.ok
    ? (analyticsRes.data as unknown as Analytics)
    : null;
  const openReports =
    (reportsRes.data as unknown as { meta?: { total: number } } | undefined)
      ?.meta?.total ?? null;

  const [hotels, airlines] = providersRes;
  const known = [
    ...hotels.map((h) => ({
      id: h.providerId,
      name: h.name,
      active: h.active,
      type: "hotel" as const,
    })),
    ...airlines.map((a) => ({
      id: a.providerId,
      name: a.name,
      active: a.active,
      type: "airline" as const,
    })),
  ];
  const cities = places.flatMap((c) =>
    c.cities.map((city) => ({
      id: city.id,
      name: `${city.name}, ${c.name}`,
      countryCode: c.code,
    })),
  );

  return (
    <div className="space-y-8">
      <PageHeader
        title="Dashboard"
        description="What the platform earned, and the work waiting for you."
      />

      <nav aria-label="Admin shortcuts" className="grid gap-3 sm:grid-cols-3">
        {[
          {
            href: "/admin/users",
            Icon: Users,
            title: "Users",
            line: "Suspend, reactivate, reset passwords",
          },
          {
            href: "/admin/bookings",
            Icon: Ticket,
            title: "Bookings",
            line: "Every flight and hotel booking",
          },
          {
            href: "/admin/reports",
            Icon: Flag,
            title: "Reports",
            line:
              openReports === null
                ? "Reported posts, comments and trips"
                : openReports === 0
                  ? "Nothing waiting"
                  : `${openReports} waiting for a decision`,
          },
        ].map(({ href, Icon, title, line }) => (
          <Link
            key={href}
            href={href}
            className="group flex items-center gap-4 rounded-[20px] border bg-card p-5 text-card-foreground transition-[border-color,translate] duration-150 ease-out hover:-translate-y-0.5 hover:border-primary focus-visible:ring-4 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-secondary text-secondary-foreground">
              <Icon className="size-5" aria-hidden />
            </span>
            <span>
              <span className="block font-bold">{title}</span>
              <span className="text-sm text-muted-foreground">{line}</span>
            </span>
          </Link>
        ))}
      </nav>

      <section aria-labelledby="money-title" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2
            id="money-title"
            className="text-[clamp(1.5rem,2.6vw,2rem)] font-extrabold"
          >
            Bookings and revenue
          </h2>
          <form method="get" className="flex flex-wrap items-end gap-3">
            <FormField label="From" htmlFor="from">
              <Input
                id="from"
                name="from"
                type="date"
                defaultValue={stats?.from ?? from}
                className={FIELD_TILE}
              />
            </FormField>
            <FormField label="To" htmlFor="to">
              <Input
                id="to"
                name="to"
                type="date"
                defaultValue={stats?.to ?? to}
                className={FIELD_TILE}
              />
            </FormField>
            <Button type="submit" className="h-11 rounded-xl px-5 font-bold">
              Show
            </Button>
          </form>
        </div>

        {stats ? (
          <div className="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)] lg:items-start">
            {/* The period's totals, printed as the stub of a receipt. */}
            <div className="@container grid gap-4 rounded-[22px] bg-accent p-6 text-accent-foreground">
              <div>
                <p className="font-mono text-[11px] font-semibold tracking-[0.12em] uppercase opacity-70">
                  Revenue · {stayDate(stats.from)} to {stayDate(stats.to)}
                </p>
                {/* F22: sized to the card, so a large total never reaches its edge. */}
                <p className="mt-1 font-heading text-[clamp(1.25rem,13cqi,2rem)] leading-tight font-extrabold break-all tabular-nums">
                  {formatCents(stats.totals.revenue)}
                </p>
              </div>
              <dl className="grid gap-1.5 border-t-[2.5px] border-dashed border-current/30 pt-4 text-sm">
                {[
                  ["Paid", formatCents(stats.totals.grossRevenue)],
                  ["Refunded", `-${formatCents(stats.totals.refunded)}`],
                  ["Bookings", String(stats.totals.bookings)],
                  ["Cancelled", String(stats.totals.cancelled)],
                ].map(([l, v]) => (
                  <div key={l} className="flex justify-between gap-3">
                    <dt className="font-semibold">{l}</dt>
                    <dd className="font-mono tabular-nums">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="grid gap-6 xl:grid-cols-2">
              <ProviderTable title="Airlines" rows={stats.airlines} />
              <ProviderTable title="Hotels" rows={stats.hotels} />
            </div>
          </div>
        ) : (
          <p className="text-muted-foreground">
            The figures could not be loaded. Check the dates and try again.
          </p>
        )}
      </section>

      <section aria-label="Add a provider" className="space-y-4">
        <ProviderOnboarding known={known} cities={cities} />
      </section>
    </div>
  );
}

/** One provider type, highest revenue first, with a bar for its share. */
function ProviderTable({ title, rows }: { title: string; rows: Stats[] }) {
  const top = Math.max(1, ...rows.map((r) => r.revenue));
  return (
    <section className="rounded-[20px] border bg-card p-5 text-card-foreground">
      <h3 className="font-sans text-lg font-bold tracking-normal">{title}</h3>
      {rows.length ? (
        <ul className="mt-3 divide-y divide-dashed">
          {rows.map((r) => (
            <li key={r.providerId} className="grid gap-1.5 py-3">
              <p className="flex items-baseline justify-between gap-3">
                <span className="min-w-0 truncate font-semibold">
                  {r.name}
                  {r.code && (
                    <span className="ml-2 font-mono text-xs text-muted-foreground">
                      {r.code}
                    </span>
                  )}
                </span>
                <span className="font-mono font-semibold tabular-nums">
                  {formatCents(r.revenue)}
                </span>
              </p>
              <span
                aria-hidden
                className="block h-1.5 overflow-hidden rounded-full bg-muted"
              >
                <span
                  className="block h-full rounded-full bg-primary"
                  style={{ width: `${Math.max(0, (r.revenue / top) * 100)}%` }}
                />
              </span>
              <p className="font-mono text-xs text-muted-foreground tabular-nums">
                {r.bookings} booking{r.bookings === 1 ? "" : "s"} ·{" "}
                {r.cancelled} cancelled · {formatCents(r.refunded)} refunded
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-muted-foreground">
          No bookings in this period.
        </p>
      )}
    </section>
  );
}
