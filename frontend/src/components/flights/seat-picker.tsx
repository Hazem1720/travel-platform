"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { NativeSelect } from "@/components/common/native-select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { api, errorMessage, unwrap } from "@/lib/api/client";
import { cn } from "@/lib/utils";

// GET /api/flight-bookings/{id}/seats has no schema in Swagger (example only).
type SeatMap = {
  segment: number;
  flightNumber: string;
  from: string;
  to: string;
  cabin: string;
  letters: string[];
  seats: { seat: string; taken: boolean; passengerIndex: number | null }[];
  passengers: { index: number; fullName: string; seat: string | null }[];
};

/**
 * FLT-28: pick a seat for each passenger (infants have none), one map per
 * flight. A seat taken by someone else meanwhile gives a 409 and the map is
 * reloaded.
 */
export function SeatPicker({ bookingId }: { bookingId: string }) {
  const [maps, setMaps] = useState<SeatMap[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [passenger, setPassenger] = useState<Record<number, number>>({});
  const [saving, setSaving] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await unwrap(
        api.GET("/api/flight-bookings/{id}/seats", {
          params: { path: { id: bookingId } },
        }),
      );
      setMaps(data as unknown as SeatMap[]);
      setError(null);
    } catch (err) {
      setError(errorMessage(err));
    }
  }, [bookingId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  async function choose(map: SeatMap, seat: string) {
    const passengerIndex = passenger[map.segment] ?? map.passengers[0]?.index;
    if (passengerIndex === undefined) return;
    setSaving(`${map.segment}-${seat}`);
    try {
      await unwrap(
        api.PATCH("/api/flight-bookings/{id}/seat", {
          params: { path: { id: bookingId } },
          body: { segment: map.segment, passengerIndex, seat },
        }),
      );
      toast.success(`Seat ${seat} chosen`);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(null);
      await load();
    }
  }

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    );
  }
  if (!maps) return <Skeleton className="h-64 w-full" />;

  return (
    <div className="grid gap-6">
      {maps.map((map) => {
        const current = passenger[map.segment] ?? map.passengers[0]?.index;
        const rows = new Map<string, SeatMap["seats"]>();
        for (const s of map.seats) {
          const row = s.seat.replace(/[A-Z]$/, "");
          rows.set(row, [...(rows.get(row) ?? []), s]);
        }
        const half = Math.ceil(map.letters.length / 2);
        return (
          <Card key={map.segment}>
            <CardHeader>
              <CardTitle>
                Seats: {map.from} → {map.to} ({map.flightNumber})
              </CardTitle>
              <CardDescription>
                {map.cabin}. Choose a passenger, then a free seat.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4">
              <div className="flex flex-wrap items-center gap-3">
                <label
                  htmlFor={`seat-passenger-${map.segment}`}
                  className="text-sm font-medium"
                >
                  Passenger
                </label>
                <NativeSelect
                  id={`seat-passenger-${map.segment}`}
                  className="w-auto"
                  value={current}
                  onChange={(e) =>
                    setPassenger((p) => ({
                      ...p,
                      [map.segment]: Number(e.target.value),
                    }))
                  }
                >
                  {map.passengers.map((p) => (
                    <option key={p.index} value={p.index}>
                      {p.fullName}
                      {p.seat ? ` (seat ${p.seat})` : " (no seat yet)"}
                    </option>
                  ))}
                </NativeSelect>
              </div>

              <div className="max-h-96 overflow-auto rounded-xl border border-dashed p-3">
                <div className="mx-auto grid w-fit gap-1.5">
                  {[...rows.entries()].map(([row, seats]) => (
                    <div key={row} className="flex items-center gap-1.5">
                      <span className="w-6 text-right text-xs text-muted-foreground tabular-nums">
                        {row}
                      </span>
                      {seats.map((s, i) => {
                        const mine = s.passengerIndex !== null;
                        const busy = saving === `${map.segment}-${s.seat}`;
                        return (
                          <button
                            key={s.seat}
                            type="button"
                            title={
                              mine
                                ? `${s.seat}: ${map.passengers.find((p) => p.index === s.passengerIndex)?.fullName}`
                                : s.taken
                                  ? `${s.seat}: taken`
                                  : `${s.seat}: free`
                            }
                            aria-label={`Seat ${s.seat}${s.taken ? ", taken" : ""}${mine ? ", yours" : ""}`}
                            disabled={(s.taken && !mine) || !!saving}
                            onClick={() => choose(map, s.seat)}
                            className={cn(
                              "grid size-8 place-items-center rounded-md border text-[10px] font-medium transition-colors",
                              i === half && "ml-4",
                              mine
                                ? "border-primary bg-primary text-primary-foreground"
                                : s.taken
                                  ? "cursor-not-allowed bg-muted text-muted-foreground/50"
                                  : "hover:border-primary hover:bg-primary/10",
                            )}
                          >
                            {busy ? (
                              <Loader2 className="size-3 animate-spin" />
                            ) : (
                              s.seat.slice(-1)
                            )}
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
              <p className="flex flex-wrap gap-4 text-xs text-muted-foreground">
                <Legend className="border-primary bg-primary" label="Yours" />
                <Legend className="bg-muted" label="Taken" />
                <Legend label="Free" />
              </p>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

function Legend({ className, label }: { className?: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={cn("size-3 rounded-sm border", className)} />
      {label}
    </span>
  );
}
