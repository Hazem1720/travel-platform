import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { PageHeader } from "@/components/common/page-header";
import { FlightBookingForm } from "@/components/flights/flight-booking-form";
import { Button } from "@/components/ui/button";
import { publicApi } from "@/lib/api/server";
import { requireUser } from "@/lib/auth/session";
import { CABINS, type CabinCategory } from "@/lib/flights/search";

// Rendering: Dynamic SSR (session, and the live flight and seats).
export const metadata: Metadata = { title: "Book your flight" };

function one(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
}

function count(value: string, fallback: number): number {
  const n = Number(value);
  return value !== "" && Number.isInteger(n) && n >= 0 && n <= 9 ? n : fallback;
}

/**
 * FLT-18 to FLT-21: passenger details, extra bags and the price summary, then
 * a 10-minute hold on the seats. Travellers only: guests are sent to log in
 * and come back here with the same choice.
 */
export default async function BookFlightPage({
  searchParams,
}: PageProps<"/flights/book">) {
  await requireUser(["user"]);
  const params = await searchParams;
  const outId = one(params.out);
  const retId = one(params.ret);
  const cabin = one(params.cabin);
  if (!outId || !(CABINS as string[]).includes(cabin)) notFound();

  const [out, ret] = await Promise.all([
    publicApi.GET("/api/flights/{id}", { params: { path: { id: outId } } }),
    retId
      ? publicApi.GET("/api/flights/{id}", { params: { path: { id: retId } } })
      : Promise.resolve(null),
  ]);
  if (!out.data || (retId && !ret?.data)) notFound();

  return (
    <div className="space-y-8">
      <Button variant="ghost" size="sm" asChild className="-ml-2">
        <Link href={`/flights/${outId}`}>
          <ArrowLeft /> Back to the flight
        </Link>
      </Button>
      <PageHeader
        title="Book your flight"
        description="Enter each passenger as on their passport. Your seats are held for 10 minutes once you continue to payment."
      />
      <FlightBookingForm
        outbound={out.data}
        inbound={ret?.data ?? null}
        cabin={cabin as CabinCategory}
        counts={{
          adults: Math.max(1, count(one(params.adults), 1)),
          children: count(one(params.children), 0),
          infants: count(one(params.infants), 0),
        }}
      />
    </div>
  );
}
