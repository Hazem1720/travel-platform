"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { BedDouble, Loader2, Lock, Minus, Plus, Users } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";

import { NativeSelect } from "@/components/common/native-select";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ApiError, api, errorMessage, unwrap } from "@/lib/api/client";
import type { FieldErrors } from "@/lib/api/errors";
import type { Schema } from "@/lib/api/types";
import { formatCents } from "@/lib/money";
import { cn } from "@/lib/utils";

import { RollingMoney } from "./rolling-money";

type Room = Schema<"HotelDetailsRoomDto">;
type Guests = { adults: number; childAges: number[] };

const label =
  "font-mono text-[11px] font-semibold tracking-[0.12em] uppercase text-muted-foreground";
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
const AGES = Array.from({ length: 18 }, (_, age) => age);

/** Spread the searched guests over the rooms as adults, up to each limit. */
function initialGuests(rooms: Room[], guests: number): Guests[] {
  let left = Math.max(guests, 1);
  return rooms.map((room, i) => {
    const roomsAfter = rooms.length - i - 1;
    const take = Math.max(1, Math.min(room.maxOccupancy, left - roomsAfter));
    left = Math.max(0, left - take);
    return { adults: take, childAges: [] };
  });
}

/**
 * HTL-16 / HTL-18: who sleeps in each chosen room (adults, and each child's
 * age), then one 10-minute hold on all the rooms together
 * (POST /hotel-bookings) and on to the reservation to accept the policies
 * and pay. The backend repeats every check; these only explain them early.
 */
export function HotelBookingForm({
  hotel,
  rooms,
  checkIn,
  checkOut,
  nights,
  guests,
}: {
  hotel: { id: string; name: string };
  rooms: Room[];
  checkIn: string;
  checkOut: string;
  nights: number;
  guests: number;
}) {
  const router = useRouter();
  const [list, setList] = useState(() => initialGuests(rooms, guests));
  const [pending, setPending] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);

  const total = rooms.reduce((n, r) => n + r.totalPrice, 0);
  const adults = list.reduce((n, g) => n + g.adults, 0);
  const children = list.reduce((n, g) => n + g.childAges.length, 0);
  const problems = rooms.map((room, i) => {
    const count = list[i].adults + list[i].childAges.length;
    if (count === 0) return "Put at least one guest in this room.";
    if (count > room.maxOccupancy) {
      return `This room sleeps ${room.maxOccupancy}. Move a guest to another room.`;
    }
    return null;
  });
  const noAdult = adults === 0;
  const blocked = noAdult || problems.some(Boolean);

  function change(i: number, next: Partial<Guests>) {
    setList((now) => now.map((g, j) => (j === i ? { ...g, ...next } : g)));
  }

  async function hold() {
    setPending(true);
    setFieldErrors({});
    setFormError(null);
    try {
      const booking = await unwrap(
        api.POST("/api/hotel-bookings", {
          body: {
            hotelId: hotel.id,
            checkIn,
            checkOut,
            rooms: rooms.map((room, i) => ({
              roomId: room.id,
              adults: list[i].adults,
              childAges: list[i].childAges,
            })),
          },
        }),
      );
      toast.success("Rooms held for 10 minutes");
      router.push(`/bookings/hotels/${booking._id}`);
    } catch (err) {
      // 409: a room was taken meanwhile; nothing was held.
      if (err instanceof ApiError && Object.keys(err.fieldErrors).length) {
        setFieldErrors(err.fieldErrors);
      }
      setFormError(errorMessage(err));
      setPending(false);
    }
  }

  const fieldMessages = Object.values(fieldErrors).flat();

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start">
      <div className="grid gap-4">
        {formError && (
          <Alert variant="destructive">
            <AlertTitle>{formError}</AlertTitle>
            {fieldMessages.length > 0 && (
              <AlertDescription>
                <ul className="list-disc pl-4">
                  {fieldMessages.map((m) => (
                    <li key={m}>{m}</li>
                  ))}
                </ul>
              </AlertDescription>
            )}
          </Alert>
        )}

        {rooms.map((room, i) => {
          const g = list[i];
          const count = g.adults + g.childAges.length;
          const full = count >= room.maxOccupancy;
          const problem = problems[i];
          return (
            <section
              key={room.id}
              aria-labelledby={`room-${room.id}`}
              className={cn(
                "grid overflow-hidden rounded-[20px] border-2 bg-card text-card-foreground transition-colors duration-150 ease-out",
                problem ? "border-destructive/60" : "border-transparent",
              )}
            >
              <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-dashed px-5 pt-5 pb-4">
                <h2
                  id={`room-${room.id}`}
                  className="flex items-baseline gap-3 font-sans text-lg font-bold tracking-normal"
                >
                  {room.type}
                  <span className="font-mono text-xs font-semibold tracking-[0.1em] text-muted-foreground uppercase">
                    Room {room.name}
                  </span>
                </h2>
                <p className="flex flex-wrap gap-x-4 text-sm text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <BedDouble className="size-4" aria-hidden />
                    {plural(room.beds, "bed")}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Users className="size-4" aria-hidden />
                    Sleeps {room.maxOccupancy}
                  </span>
                </p>
              </header>

              <div className="grid gap-4 px-5 py-4 sm:grid-cols-2">
                <Stepper
                  id={`adults-${room.id}`}
                  title="Adults"
                  hint="18 or older"
                  value={g.adults}
                  min={0}
                  canAdd={!full}
                  onChange={(adults) => change(i, { adults })}
                />
                <Stepper
                  id={`children-${room.id}`}
                  title="Children"
                  hint="0 to 17"
                  value={g.childAges.length}
                  min={0}
                  canAdd={!full}
                  onChange={(n) =>
                    change(i, {
                      childAges:
                        n > g.childAges.length
                          ? [...g.childAges, 8]
                          : g.childAges.slice(0, n),
                    })
                  }
                />
              </div>

              {/* Each child's age: rows open and close instead of popping. */}
              <AnimatePresence initial={false}>
                {g.childAges.map((age, c) => (
                  <motion.div
                    key={c}
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden"
                  >
                    <label className="flex items-center justify-between gap-4 px-5 pb-3">
                      <span className="text-sm font-semibold">
                        Child {c + 1}, age
                      </span>
                      <NativeSelect
                        value={age}
                        onChange={(e) =>
                          change(i, {
                            childAges: g.childAges.map((a, k) =>
                              k === c ? Number(e.target.value) : a,
                            ),
                          })
                        }
                        className="h-10 w-28 rounded-xl border-transparent bg-muted font-semibold shadow-none dark:bg-muted"
                      >
                        {AGES.map((a) => (
                          <option key={a} value={a}>
                            {a === 0 ? "Under 1" : a}
                          </option>
                        ))}
                      </NativeSelect>
                    </label>
                  </motion.div>
                ))}
              </AnimatePresence>

              <footer className="flex flex-wrap items-center justify-between gap-2 bg-muted px-5 py-3 text-sm">
                <span
                  className={cn(
                    "font-semibold",
                    problem ? "text-destructive" : "text-muted-foreground",
                  )}
                  aria-live="polite"
                >
                  {problem ?? `${count} of ${room.maxOccupancy} places`}
                </span>
                <span className="font-mono font-semibold tabular-nums">
                  {formatCents(room.pricePerNight)} × {plural(nights, "night")}{" "}
                  = {formatCents(room.totalPrice)}
                </span>
              </footer>
            </section>
          );
        })}
      </div>

      <aside className="sticky top-24 grid gap-4 rounded-[22px] bg-accent p-6 text-accent-foreground">
        <div>
          <p className="font-mono text-[11px] font-semibold tracking-[0.12em] uppercase opacity-70">
            Your stay
          </p>
          <p className="mt-1 text-lg leading-snug font-bold">{hotel.name}</p>
          <p className="text-sm font-semibold opacity-80">
            {plural(rooms.length, "room")} · {plural(nights, "night")} ·{" "}
            {plural(adults, "adult")}
            {children
              ? ` · ${children} ${children === 1 ? "child" : "children"}`
              : ""}
          </p>
        </div>
        <div className="border-t-[2.5px] border-dashed border-current/30 pt-4">
          <p className="font-mono text-[11px] font-semibold tracking-[0.12em] uppercase opacity-70">
            Total
          </p>
          <RollingMoney
            cents={total}
            className="font-heading text-[2rem] leading-tight font-extrabold"
          />
        </div>
        {noAdult && (
          <p className="rounded-xl bg-stub-ink/10 px-3 py-2 text-sm font-semibold">
            A reservation needs at least one adult.
          </p>
        )}
        <button
          type="button"
          onClick={hold}
          disabled={pending || blocked}
          className="inline-flex h-13 w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-stub-ink text-base font-bold text-chrome-foreground transition-transform duration-150 ease-out hover:-translate-y-0.5 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:translate-y-0"
        >
          {pending ? (
            <Loader2 className="size-5 animate-spin" />
          ) : (
            <Lock className="size-5" />
          )}
          Hold rooms and pay
        </button>
        <p className="text-xs font-semibold opacity-75">
          The rooms are held for 10 minutes. Next you accept the hotel&apos;s
          policies and pay by card.
        </p>
      </aside>
    </div>
  );
}

function Stepper({
  id,
  title,
  hint,
  value,
  min,
  canAdd,
  onChange,
}: {
  id: string;
  title: string;
  hint: string;
  value: number;
  min: number;
  canAdd: boolean;
  onChange: (value: number) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl bg-muted px-4 py-3">
      <div>
        <p id={id} className="font-semibold">
          {title}
        </p>
        <p className={label}>{hint}</p>
      </div>
      <div
        className="flex items-center gap-2"
        role="group"
        aria-labelledby={id}
      >
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label={`One ${title.toLowerCase()} less`}
          disabled={value <= min}
          onClick={() => onChange(value - 1)}
        >
          <Minus />
        </Button>
        <span
          className="w-6 text-center font-mono text-lg font-bold tabular-nums"
          aria-live="polite"
        >
          {value}
        </span>
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label={`One ${title.toLowerCase()} more`}
          disabled={!canAdd}
          onClick={() => onChange(value + 1)}
        >
          <Plus />
        </Button>
      </div>
    </div>
  );
}
