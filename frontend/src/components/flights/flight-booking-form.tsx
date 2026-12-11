"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Calculator, Loader2, Lock, Minus, Plus } from "lucide-react";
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
import { cn } from "@/lib/utils";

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

/** Whole years between a YYYY-MM-DD birth date and a YYYY-MM-DD day. */
function ageOn(birth: string, day: string): number {
  const [by, bm, bd] = birth.split("-").map(Number);
  const [y, m, d] = day.split("-").map(Number);
  return y - by - (m < bm || (m === bm && d < bd) ? 1 : 0);
}

const AGE_RULES: Record<
  PassengerType,
  [min: number, max: number, text: string]
> = {
  adult: [12, Infinity, "An adult is 12 or older"],
  child: [2, 11, "A child is 2 to 11 years old"],
  infant: [0, 1, "An infant is under 2"],
};

/**
 * GEN-02: the same checks as the backend's PassengerDto, in plain words and
 * before anything is sent, keyed like the backend's details
 * ("passengers.0.fullName") so they land under the same fields.
 */
function checkPassengers(
  passengers: PassengerInput[],
  departureDate: string,
): FieldErrors {
  const out: FieldErrors = {};
  passengers.forEach((p, i) => {
    const key = (field: string) => `passengers.${i}.${field}`;
    if (!p.fullName.trim()) {
      out[key("fullName")] = ["Enter the name as it is on the passport."];
    }
    if (!p.dateOfBirth) {
      out[key("dateOfBirth")] = ["Enter the date of birth."];
    } else if (p.dateOfBirth > departureDate) {
      out[key("dateOfBirth")] = ["The date of birth is after the flight."];
    } else {
      const age = ageOn(p.dateOfBirth, departureDate);
      const [min, max, text] = AGE_RULES[p.type];
      if (age < min || age > max) {
        out[key("dateOfBirth")] = [
          `${text} on the departure date. Check the date or the passenger type.`,
        ];
      }
    }
    if (!/^[A-Z0-9]{5,20}$/.test(p.passportNumber.trim().toUpperCase())) {
      out[key("passportNumber")] = [
        p.passportNumber.trim()
          ? "Use 5 to 20 letters or digits, with no spaces or dashes."
          : "Enter the passport or ID number.",
      ];
    }
  });
  return out;
}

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
  // Moves focus to the error summary after a failed submit, so keyboard and
  // screen-reader users land on what needs fixing.
  const errorBox = useRef<HTMLDivElement>(null);
  const focusErrors = () =>
    requestAnimationFrame(() => errorBox.current?.focus());

  // F13: the summary follows the passenger types as they are changed.
  const current = {
    adults: passengers.filter((p) => p.type === "adult").length,
    children: passengers.filter((p) => p.type === "child").length,
    infants: passengers.filter((p) => p.type === "infant").length,
  };

  const flights = inbound ? [outbound, inbound] : [outbound];
  const cabins = flights.map((f) => f.cabins.find((c) => c.category === cabin));
  // A round trip uses the stricter limits of the two flights.
  const maxKg = Math.min(...cabins.map((c) => c?.maxKgPerBag ?? 0));
  const extraBagsAllowed = flights.every((f) => f.airline.extraBagPrice != null)
    ? Math.min(...flights.map((f) => f.airline.maxExtraBags ?? 0))
    : 0;

  function update(index: number, change: Partial<PassengerInput>) {
    setQuote(null);
    // A field's error goes as soon as it is edited, not at the next submit.
    setFieldErrors((errors) => {
      const prefix = `passengers.${index}.`;
      const keep = Object.entries(errors).filter(
        ([key]) =>
          !key.startsWith(prefix) ||
          !Object.keys(change).some(
            (f) =>
              key === `${prefix}${f}` ||
              (f === "bags" && key.startsWith(`${prefix}extraBags`)) ||
              (f === "type" && key === `${prefix}dateOfBirth`),
          ),
      );
      return keep.length === Object.keys(errors).length
        ? errors
        : Object.fromEntries(keep);
    });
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
    focusErrors();
  }

  async function onReview(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = checkPassengers(passengers, outbound.departureDate);
    if (Object.keys(found).length) {
      setFieldErrors(found);
      setFormError("Some details need fixing");
      focusErrors();
      return;
    }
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
          <Alert
            ref={errorBox}
            tabIndex={-1}
            variant="destructive"
            className="outline-none"
          >
            <AlertTitle>{formError}</AlertTitle>
            {generalErrors.length > 0 ? (
              <AlertDescription>
                <ul className="list-disc pl-4">
                  {generalErrors.map((m) => (
                    <li key={m}>{m}</li>
                  ))}
                </ul>
              </AlertDescription>
            ) : (
              Object.keys(fieldErrors).length > 0 && (
                <AlertDescription>
                  Check the passenger details marked below.
                </AlertDescription>
              )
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

        {/* F12: one clear next step at a time. Any edit clears the price,
            so "Review the price" (a solid primary button) only shows while
            there is no price; once there is one, the next step is to hold. */}
        {quote ? (
          // F11: on phones the summary is below the form, so the total and
          // the Hold button come here, right where the traveller is.
          <div className="grid gap-3 rounded-[20px] border-2 border-accent bg-card p-4 lg:hidden">
            <Row label="Total" value={money(quote.price.total)} strong />
            <HoldButton pending={pending} onHold={onHold} />
          </div>
        ) : (
          <Button type="submit" size="lg" disabled={!!pending}>
            {pending === "quote" ? (
              <Loader2 className="animate-spin" />
            ) : (
              <Calculator />
            )}
            Review the price
          </Button>
        )}
      </form>

      {/* F10: the same mustard stub as the hotel booking summary (DESIGN.md:
          one mustard stub per ticket, a stub-ink button on it). */}
      <aside className="grid gap-4 rounded-[22px] bg-accent p-6 text-accent-foreground lg:sticky lg:top-24">
        <div>
          <p className="font-mono text-[11px] font-semibold tracking-[0.12em] uppercase opacity-70">
            Your trip
          </p>
          <p className="mt-1 font-heading text-xl font-extrabold">
            {flights.map((f) => f.from.code).join(" · ")}
            {" → "}
            {flights[flights.length - 1].to.code}
          </p>
          <p className="text-sm font-semibold opacity-80">
            {cabin} · {passengerSummary(current)}
          </p>
        </div>
        <div className="grid gap-3 border-t-[2.5px] border-dashed border-current/30 pt-4">
          {flights.map((f, i) => (
            <div key={f._id} className="text-sm">
              <p className="font-bold">
                {i === 0 ? "Out" : "Back"}: {f.from.code} → {f.to.code}
              </p>
              <p className="opacity-80">
                {f.airline.name} {f.flightNumber} ·{" "}
                {localDate(f.departure.local)}
              </p>
              <p className="font-mono tabular-nums opacity-80">
                {localTime(f.departure.local)} → {localTime(f.arrival.local)} (
                {duration(f.durationMinutes)})
              </p>
            </div>
          ))}
        </div>
        <div className="border-t-[2.5px] border-dashed border-current/30 pt-4">
          {quote ? (
            <div className="grid gap-2 text-sm">
              <Row label="Fares" value={money(quote.price.fares)} />
              <Row label="Extra bags" value={money(quote.price.baggageFees)} />
              <p className="mt-2 font-mono text-[11px] font-semibold tracking-[0.12em] uppercase opacity-70">
                Total
              </p>
              <p className="font-heading text-[2rem] leading-tight font-extrabold tabular-nums">
                {money(quote.price.total)}
              </p>
              <HoldButton
                pending={pending}
                onHold={onHold}
                tone="stub"
                className="mt-2 hidden lg:inline-flex"
              />
              <p className="text-xs font-semibold opacity-75">
                The seats are held for 10 minutes at this price while you accept
                the policies and pay.
              </p>
            </div>
          ) : (
            <p className="text-sm font-semibold opacity-80">
              Fill in the passengers and choose &quot;Review the price&quot; to
              see the total.
            </p>
          )}
        </div>
      </aside>
    </div>
  );
}

function HoldButton({
  pending,
  onHold,
  tone = "accent",
  className,
}: {
  pending: "quote" | "hold" | null;
  onHold: () => void;
  /** "stub": the dark button on the mustard stub, as on the hotel summary. */
  tone?: "accent" | "stub";
  className?: string;
}) {
  return (
    <Button
      size="lg"
      variant="accent"
      className={cn(
        tone === "stub" &&
          "h-13 rounded-2xl bg-stub-ink text-chrome-foreground hover:bg-stub-ink/90",
        className,
      )}
      onClick={onHold}
      disabled={!!pending}
    >
      {pending === "hold" ? <Loader2 className="animate-spin" /> : <Lock />}
      Hold seats and continue
    </Button>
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
