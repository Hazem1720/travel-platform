"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Eye, FileDown, Globe, Lock, Pencil, Trash2 } from "lucide-react";

import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { Button } from "@/components/ui/button";
import { api, unwrap } from "@/lib/api/client";
import { cn } from "@/lib/utils";

import { Reveal } from "./reveal";
import { TripDetailsForm } from "./trip-details-form";
import { useMutate } from "./use-mutate";

/**
 * The trip's own controls under its teal band: Private or Public (ITN-20),
 * edit the details (ITN-01), download the PDF (ITN-28), delete (ITN-01).
 */
export function TripActions({
  trip,
  countries,
  today,
}: {
  trip: {
    _id: string;
    title: string;
    countries: string[];
    startDate: string;
    visibility: "Public" | "Private";
  };
  countries: { code: string; name: string }[];
  today: string;
}) {
  const router = useRouter();
  const { run, pending } = useMutate();
  const [editing, setEditing] = useState(false);
  const isPublic = trip.visibility === "Public";

  function setVisibility(visibility: "Public" | "Private") {
    if (visibility === trip.visibility) return;
    run(
      () =>
        unwrap(
          api.PATCH("/api/itineraries/{id}", {
            params: { path: { id: trip._id } },
            body: { visibility },
          }),
        ),
      visibility === "Public"
        ? "Shared: anyone can now find and read this trip"
        : "Private again: removed from shared trips",
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div
          role="radiogroup"
          aria-label="Who can see this trip"
          className="inline-flex rounded-xl bg-muted p-1"
        >
          {(["Private", "Public"] as const).map((v) => {
            const on = trip.visibility === v;
            const Icon = v === "Public" ? Globe : Lock;
            return (
              <button
                key={v}
                type="button"
                role="radio"
                aria-checked={on}
                disabled={pending}
                onClick={() => setVisibility(v)}
                className={cn(
                  "inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg px-3.5 text-sm font-bold transition-colors duration-150 ease-out focus-visible:ring-4 focus-visible:ring-ring/50 focus-visible:outline-none",
                  on
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon className="size-4" aria-hidden />
                {v}
              </button>
            );
          })}
        </div>
        {isPublic && (
          <Button variant="ghost" size="sm" asChild>
            <Link href={`/itineraries/${trip._id}`}>
              <Eye /> See it as others do
            </Link>
          </Button>
        )}
        <span className="flex-1" />
        <Button
          variant="outline"
          size="sm"
          onClick={() => setEditing((e) => !e)}
          aria-expanded={editing}
        >
          <Pencil /> Edit details
        </Button>
        <Button variant="outline" size="sm" asChild>
          <a href={`/api/itineraries/${trip._id}/pdf`} download>
            <FileDown /> PDF
          </a>
        </Button>
        <ConfirmDialog
          title="Delete this trip?"
          description="Every day, activity and budget entry goes with it. Bookings stay booked. This cannot be undone."
          confirmLabel="Delete trip"
          onConfirm={async () => {
            const ok = await run(() =>
              unwrap(
                api.DELETE("/api/itineraries/{id}", {
                  params: { path: { id: trip._id } },
                }),
              ),
            );
            if (ok) router.push("/my/itineraries");
          }}
        >
          <Button variant="ghost" size="sm" className="text-destructive">
            <Trash2 /> Delete
          </Button>
        </ConfirmDialog>
      </div>

      <Reveal open={editing}>
        <div className="rounded-[20px] border bg-card p-5 text-card-foreground">
          <TripDetailsForm
            countries={countries}
            itineraryId={trip._id}
            initial={{
              title: trip.title,
              countries: trip.countries,
              startDate: trip.startDate.slice(0, 10),
            }}
            today={today}
            onDone={() => setEditing(false)}
          />
        </div>
      </Reveal>
    </div>
  );
}
