"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, Lock, Minus, Plus } from "lucide-react";
import { toast } from "sonner";

import { FormField } from "@/components/common/form-field";
import { NativeSelect } from "@/components/common/native-select";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { ApiError, api, errorMessage, unwrap } from "@/lib/api/client";
import type { FieldErrors } from "@/lib/api/errors";
import type { Schema } from "@/lib/api/types";
import {
  duration,
  localDate,
  localTime,
  money,
  passengerSummary,
} from "@/lib/flights/format";
import type { CabinCategory } from "@/lib/flights/search";

type Flight = Schema<"FlightDetailsDto">;
type Quote = Schema<"FlightQuoteResultDto">;
type PassengerType = Schema<"PassengerDto">["type"];

type PassengerInput = {
  type: PassengerType;
  fullName: string;
  dateOfBirth: string;
  passportNumber: string;
  /** Weight of each extra bag in kg. */
  bags: number[];
};

const TYPE_LABELS: Record<PassengerType, string> = {
  adult: "Adult (12+)",
  child: "Child (2-11)",
  infant: "Infant (under 2)",
};

function initialPassengers(counts: {
  adults: number;
  children: number;
  infants: number;
}): PassengerInput[] {
  const make = (type: PassengerType, n: number) =>
    Array.from({ length: n }, () => ({
      type,
      fullName: "",
      dateOfBirth: "",
      passportNumber: "",
      bags: [],
    }));
  return [
    ...make("adult", counts.adults),
    ...make("child", counts.children),
    ...make("infant", counts.infants),
  ];
}

/**
 * FLT-18 / FLT-19 / FLT-20 / FLT-21 / FLT-12 (b). Step 1: passengers and
 * extra bags. Step 2: the backend's price summary (POST /flight-bookings,
 * nothing reserved). Step 3: hold the seats for 10 minutes at that price
 * (POST /flight-bookings/hold) and go to the booking to accept the policies
 * and pay.
 */
export function FlightBookingForm({
  outbound,
  inbound,
  cabin,
  counts,
}: {
  outbound: Flight;
  inbound: Flight | null;
  cabin: CabinCategory;
  counts: { adults: number; children: number; infants: number };
}) {
  const router = useRouter();
  const [passengers, setPassengers] = useState(() => initialPassengers(counts));
  const [quote, setQuote] = useState<Quote | null>(null);
  const [pending, setPending] = useState<"quote" | "hold" | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);

  const flights = inbound ? [outbound, inbound] : [outbound];
  const cabins = flights.map((f) => f.cabins.find((c) => c.category === cabin));
  // A round trip uses the stricter limits of the two flights.
  const maxKg = Math.min(...cabins.map((c) => c?.maxKgPerBag ?? 0));
  const extraBagsAllowed = flights.every((f) => f.airline.extraBagPrice != null)
    ? Math.min(...flights.map((f) => f.airline.maxExtraBags ?? 0))
    : 0;

  function update(index: number, change: Partial<PassengerInput>) {
    setQuote(null);
    setPassengers((list) =>
      list.map((p, i) => (i === index ? { ...p, ...change } : p)),
    );
  }

  function body() {
    return {
      outboundFlightId: outbound._id,
      returnFlightId: inbound?._id,
      cabin,
      passengers: passengers.map((p) => ({
        type: p.type,
        fullName: p.fullName.trim(),
        dateOfBirth: p.dateOfBirth,
        passportNumber: p.passportNumber.trim(),
        extraBags: p.bags.map((weightKg) => ({ weightKg })),
      })),
    };
  }

  function fail(err: unknown) {
    if (err instanceof ApiError && Object.keys(err.fieldErrors).length) {
      setFieldErrors(err.fieldErrors);
      setFormError(err.message);
    } else {
      setFormError(errorMessage(err));
    }
  }

  async function onReview(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending("quote");
    setFieldErrors({});
    setFormError(null);
    try {
      setQuote(
        await unwrap(api.POST("/api/flight-bookings", { body: body() })),
      );
    } catch (err) {
      fail(err);
    } finally {
      setPending(null);
    }
  }

  async function onHold() {
    setPending("hold");
    setFormError(null);
    try {
      const booking = await unwrap(
        api.POST("/api/flight-bookings/hold", { body: body() }),
      );
      toast.success("Seats held for 10 minutes");
      router.push(`/bookings/flights/${booking._id}`);
    } catch (err) {
      // 409: the seats were taken meanwhile; the summary is no longer valid.
      setQuote(null);
      fail(err);
      setPending(null);
    }
  }

  const errorsFor = (i: number, field: string) =>
    fieldErrors[`passengers.${i}.${field}`];
  const generalErrors = Object.entries(fieldErrors)
    .filter(([key]) => !/^passengers\.\d+\./.test(key))
    .flatMap(([, messages]) => messages);

  return (
    <div className="grid gap-8 lg:grid-cols-[1.6fr_1fr] lg:items-start">
      <form onSubmit={onReview} noValidate className="grid gap-6">
        {formError && (
          <Alert variant="destructive">
            <AlertTitle>{formError}</AlertTitle>
            {generalErrors.length > 0 && (
              <AlertDescription>
                <ul className="list-disc pl-4">
                  {generalErrors.map((m) => (
                    <li key={m}>{m}</li>
                  ))}
                </ul>
              </AlertDescription>
            )}
          </Alert>
        )}

        {passengers.map((p, i) => {
          const id = (field: string) => `p${i}-${field}`;
          return (
            <Card key={i}>
              <CardHeader>
                <CardTitle>
                  Passenger {i + 1}: {TYPE_LABELS[p.type]}
                </CardTitle>
                <CardDescription>
                  {p.type === "infant"
                    ? "Sits on an adult's lap, no seat. Pays 10% of the fare."
                    : "Takes a seat and pays the cabin fare."}
                </CardDescription>
              </CardHeader>
              <CardContent className="grid gap-4 sm:grid-cols-2">
                <FormField
                  label="Full name"
                  htmlFor={id("name")}
                  errors={errorsFor(i, "fullName")}
                  className="sm:col-span-2"
                >
                  <Input
                    id={id("name")}
                    value={p.fullName}
                    onChange={(e) => update(i, { fullName: e.target.value })}
                    autoComplete={i === 0 ? "name" : "off"}
                    required
                    aria-invalid={!!errorsFor(i, "fullName")}
                  />
                </FormField>
                <FormField
                  label="Passenger type"
                  htmlFor={id("type")}
                  errors={errorsFor(i, "type")}
                >
                  <NativeSelect
                    id={id("type")}
                    value={p.type}
                    onChange={(e) =>
                      update(i, { type: e.target.value as PassengerType })
                    }
                  >
                    {(Object.keys(TYPE_LABELS) as PassengerType[]).map((t) => (
                      <option key={t} value={t}>
                        {TYPE_LABELS[t]}
                      </option>
                    ))}
                  </NativeSelect>
                </FormField>
                <FormField
                  label="Date of birth"
                  htmlFor={id("dob")}
                  errors={errorsFor(i, "dateOfBirth")}
                  hint="Must match the type on the departure date"
                >
                  <Input
                    id={id("dob")}
                    type="date"
                    value={p.dateOfBirth}
                    max={outbound.departureDate}
                    onChange={(e) => update(i, { dateOfBirth: e.target.value })}
                    required
                    aria-invalid={!!errorsFor(i, "dateOfBirth")}
                  />
                </FormField>
                <FormField
                  label="Passport or ID number"
                  htmlFor={id("passport")}
                  errors={errorsFor(i, "passportNumber")}
                  className="sm:col-span-2"
                >
                  <Input
                    id={id("passport")}
                    value={p.passportNumber}
                    onChange={(e) =>
                      update(i, { passportNumber: e.target.value })
                    }
                    autoComplete="off"
                    required
                    aria-invalid={!!errorsFor(i, "passportNumber")}
                  />
                </FormField>

                {extraBagsAllowed > 0 && (
                  <div className="grid gap-3 sm:col-span-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-medium">Extra bags</p>
                        <p className="text-sm text-muted-foreground">
                          Up to {extraBagsAllowed} per passenger, {maxKg} kg
                          each
                          {flights.length > 1 ? ", on both flights" : ""}.
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          aria-label="One bag less"
                          disabled={!p.bags.length}
                          onClick={() =>
                            update(i, { bags: p.bags.slice(0, -1) })
                          }
                        >
                          <Minus />
                        </Button>
                        <span className="w-6 text-center tabular-nums">
                          {p.bags.length}
                        </span>
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          aria-label="One bag more"
                          disabled={p.bags.length >= extraBagsAllowed}
                          onClick={() =>
                            update(i, { bags: [...p.bags, maxKg] })
                          }
                        >
                          <Plus />
                        </Button>
                      </div>
                    </div>
                    {p.bags.map((kg, b) => (
                      <FormField
                        key={b}
                        label={`Bag ${b + 1} weight (kg)`}
                        htmlFor={id(`bag${b}`)}
                        className="max-w-48"
                      >
                        <Input
                          id={id(`bag${b}`)}
                          type="number"
                          min={1}
                          max={maxKg}
                          value={kg}
                          onChange={(e) =>
                            update(i, {
                              bags: p.bags.map((w, j) =>
                                j === b ? Number(e.target.value) : w,
                              ),
                            })
                          }
                        />
                      </FormField>
                    ))}
                    {errorsFor(i, "extraBags") && (
                      <p className="text-sm text-destructive">
                        {errorsFor(i, "extraBags")!.join(" ")}
                      </p>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}

        <Button
          type="submit"
          size="lg"
          variant="secondary"
          disabled={!!pending}
        >
          {pending === "quote" && <Loader2 className="animate-spin" />}
          {quote ? "Update the price" : "Review the price"}
        </Button>
      </form>

      <aside className="lg:sticky lg:top-24">
        {/* The trip summary is the ticket's stub: teal header, perforation,
            and the one mustard action once the price is known. */}
        <Card className="gap-5 overflow-hidden pt-0">
          <div className="bg-chrome px-6 py-4 text-chrome-foreground">
            <p className="font-mono text-[11px] font-semibold tracking-[0.12em] uppercase opacity-80">
              Your trip
            </p>
            <p className="mt-1 font-heading text-xl font-extrabold">
              {flights.map((f) => f.from.code).join(" · ")}
              {" → "}
              {flights[flights.length - 1].to.code}
            </p>
            <p className="text-sm font-semibold opacity-80">
              {cabin} · {passengerSummary(counts)}
            </p>
          </div>
          <CardContent className="grid gap-4">
            {flights.map((f, i) => (
              <div key={f._id} className="text-sm">
                <p className="font-medium">
                  {i === 0 ? "Out" : "Back"}: {f.from.code} → {f.to.code}
                </p>
                <p className="text-muted-foreground">
                  {f.airline.name} {f.flightNumber} ·{" "}
                  {localDate(f.departure.local)}
                </p>
                <p className="text-muted-foreground">
                  {localTime(f.departure.local)} → {localTime(f.arrival.local)}{" "}
                  ({duration(f.durationMinutes)})
                </p>
              </div>
            ))}
            <Separator />
            {quote ? (
              <div className="grid gap-2 text-sm">
                <Row label="Fares" value={money(quote.price.fares)} />
                <Row
                  label="Extra bags"
                  value={money(quote.price.baggageFees)}
                />
                <Separator />
                <Row label="Total" value={money(quote.price.total)} strong />
                <Button
                  size="lg"
                  variant="accent"
                  className="mt-2"
                  onClick={onHold}
                  disabled={!!pending}
                >
                  {pending === "hold" ? (
                    <Loader2 className="animate-spin" />
                  ) : (
                    <Lock />
                  )}
                  Hold seats and continue
                </Button>
                <p className="text-xs text-muted-foreground">
                  The seats are held for 10 minutes at this price while you
                  accept the policies and pay.
                </p>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                Fill in the passengers and choose &quot;Review the price&quot;
                to see the total.
              </p>
            )}
          </CardContent>
        </Card>
      </aside>
    </div>
  );
}

function Row({
  label,
  value,
  strong,
}: {
  label: string;
  value: string;
  strong?: boolean;
}) {
  return (
    <div
      className={`flex justify-between ${strong ? "text-base font-bold" : ""}`}
    >
      <span>{label}</span>
      <span
        className={
          strong
            ? "font-heading text-lg tabular-nums"
            : "font-mono tabular-nums"
        }
      >
        {value}
      </span>
    </div>
  );
}
