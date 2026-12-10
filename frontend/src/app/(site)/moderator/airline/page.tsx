import type { Metadata } from "next";
import Link from "next/link";
import { Plane, Ticket } from "lucide-react";

import { EmptyState } from "@/components/common/empty-state";
import { AirlineLogo } from "@/components/flights/flight-card";
import {
  AirlineProfileForm,
  BaggagePolicyForm,
  CancellationPolicyForm,
} from "@/components/moderator/airline-profile";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { serverApi } from "@/lib/api/server";
import { requireUser } from "@/lib/auth/session";

// Rendering: Dynamic SSR (session).
export const metadata: Metadata = { title: "My airline" };

/**
 * FLT-01, FLT-08, FLT-09: the airline moderator's own airline. Its card on
 * a teal band with the way to flights and bookings, then the profile and
 * logo, the extra-bag policy and the refund tiers, each saved on its own.
 */
export default async function MyAirlinePage() {
  const user = await requireUser(["airline_moderator"]);
  const airlineId = user.assignedProviderId;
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
  const { data: airline } = await api.GET("/api/airlines/{id}", {
    params: { path: { id: airlineId } },
  });
  if (!airline) {
    return (
      <EmptyState
        livery
        title="Your airline is not available"
        description="It may have been deactivated by an admin. Ask them to reactivate it."
      />
    );
  }
  const editable = {
    ...airline,
    cancellationTiers: airline.cancellationTiers ?? [],
  };

  return (
    <div className="space-y-6">
      <header className="overflow-hidden rounded-[22px] chrome-scope bg-chrome text-chrome-foreground">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-4 px-6 pt-7 pb-8 sm:px-8">
          <AirlineLogo
            name={airline.name}
            logo={airline.logo}
            className="size-16 border-chrome-foreground/30 text-lg"
          />
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-mono text-sm font-semibold tracking-[0.12em] text-chrome-muted uppercase">
                {airline.code}
              </span>
              <Badge variant={airline.isActive ? "success" : "destructive"}>
                {airline.isActive ? "Flights in search" : "Deactivated"}
              </Badge>
            </div>
            <h1 className="text-[clamp(1.8rem,3.4vw,2.9rem)] leading-[1.05] font-extrabold text-balance">
              {airline.name}
            </h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild>
              <Link href="/moderator/airline/flights">
                <Plane /> Flights
              </Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/moderator/airline/bookings">
                <Ticket /> Bookings
              </Link>
            </Button>
          </div>
        </div>
        <div aria-hidden className="h-2.5 livery-band" />
      </header>

      <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
        <div className="grid gap-6">
          <AirlineProfileForm airline={editable} />
          <BaggagePolicyForm airline={editable} />
        </div>
        <CancellationPolicyForm airline={editable} />
      </div>
    </div>
  );
}
