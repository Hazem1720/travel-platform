// Every airport (FLT-02), for the airport suggestions on flight forms. The
// endpoint returns at most 10 per page.
import "server-only";

import { publicApi } from "@/lib/api/server";
import type { Schema } from "@/lib/api/types";

export type Airport = Schema<"AirportDto">;

export async function loadAirports(): Promise<Airport[]> {
  const first = await publicApi.GET("/api/airports", {
    params: { query: { page: 1, limit: 10, sort: "code:asc" } },
  });
  if (!first.data) return [];
  const pages = Math.min(first.data.meta.totalPages, 30);
  const rest = await Promise.all(
    Array.from({ length: pages - 1 }, (_, i) =>
      publicApi.GET("/api/airports", {
        params: { query: { page: i + 2, limit: 10, sort: "code:asc" } },
      }),
    ),
  );
  return [first, ...rest].flatMap((r) => r.data?.data ?? []);
}
