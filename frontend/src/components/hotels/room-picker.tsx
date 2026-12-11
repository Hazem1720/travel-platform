"use client";

import { useState, useSyncExternalStore } from "react";
import { ArrowRight, BedDouble, Check, Users } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

import type { Schema } from "@/lib/api/types";
import { PLATFORM_CURRENCY_NAME, formatCents } from "@/lib/money";

import { RollingMoney } from "./rolling-money";
import { cn } from "@/lib/utils";

type Room = Schema<"HotelDetailsRoomDto">;

const noop = () => () => {};

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/**
 * HTL-15: the rooms free for the whole stay, to tick one or more and carry
 * on to booking. A plain GET form (one `room` per ticked box), so it works
 * without JavaScript; with it, the stub keeps a running total and says
 * whether the chosen rooms sleep everyone.
 */
export function RoomPicker({
  hotelId,
  rooms,
  checkIn,
  checkOut,
  guests,
}: {
  hotelId: string;
  rooms: Room[];
  checkIn: string;
  checkOut: string;
  guests: number;
}) {
  const [picked, setPicked] = useState<string[]>([]);
  // The button only disables itself once JavaScript runs, so the form can
  // still be sent from the server-rendered HTML.
  const ready = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
  const chosen = rooms.filter((r) => picked.includes(r.id));
  const sleeps = chosen.reduce((n, r) => n + r.maxOccupancy, 0);
  const total = chosen.reduce((n, r) => n + r.totalPrice, 0);
  const nights = rooms[0]?.nights ?? 0;
  const short = chosen.length > 0 && sleeps < guests;

  function toggle(id: string) {
    setPicked((now) =>
      now.includes(id) ? now.filter((x) => x !== id) : [...now, id],
    );
  }

  return (
    <form
      action="/hotels/book"
      method="get"
      className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_280px] lg:items-start"
    >
      <input type="hidden" name="hotel" value={hotelId} />
      <input type="hidden" name="checkIn" value={checkIn} />
      <input type="hidden" name="checkOut" value={checkOut} />
      <input type="hidden" name="guests" value={guests} />

      <fieldset className="grid gap-3">
        <legend className="sr-only">Choose your rooms</legend>
        {rooms.map((room) => {
          const on = picked.includes(room.id);
          return (
            <label
              key={room.id}
              className={cn(
                "group grid cursor-pointer grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-3 rounded-[20px] border-2 bg-card p-4 text-card-foreground transition-[border-color,translate] duration-150 ease-out hover:-translate-y-0.5 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:p-5",
                on ? "border-primary" : "border-transparent",
              )}
            >
              <input
                type="checkbox"
                name="room"
                value={room.id}
                checked={on}
                onChange={() => toggle(room.id)}
                className="peer sr-only"
              />
              <span
                aria-hidden
                className={cn(
                  "grid size-7 place-items-center rounded-lg border-2 transition-colors duration-150 ease-out peer-focus-visible:ring-4 peer-focus-visible:ring-ring",
                  on
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-background",
                )}
              >
                <Check
                  className={cn(
                    "size-4 transition-[opacity,scale] duration-150 ease-out motion-reduce:scale-100",
                    on ? "scale-100 opacity-100" : "scale-50 opacity-0",
                  )}
                />
              </span>
              <span className="grid gap-1">
                <span className="flex flex-wrap items-baseline gap-x-3">
                  <span className="text-lg font-bold">{room.type}</span>
                  <span className="font-mono text-xs font-semibold tracking-[0.1em] text-muted-foreground uppercase">
                    Room {room.name}
                  </span>
                </span>
                <span className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <BedDouble className="size-4" aria-hidden />
                    {plural(room.beds, "bed")}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Users className="size-4" aria-hidden />
                    Sleeps {room.maxOccupancy}
                  </span>
                </span>
              </span>
              <span className="col-span-2 border-t border-dashed pt-3 text-left sm:col-span-1 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-5 sm:text-right">
                <span className="block font-heading text-xl font-bold tabular-nums">
                  {formatCents(room.totalPrice)}
                </span>
                <span className="block text-sm text-muted-foreground">
                  {formatCents(room.pricePerNight)} ×{" "}
                  {plural(room.nights, "night")}
                </span>
              </span>
            </label>
          );
        })}
      </fieldset>

      <aside className="sticky top-24 grid gap-4 rounded-[22px] bg-accent p-6 text-accent-foreground">
        <p className="font-mono text-[11px] font-semibold tracking-[0.12em] uppercase opacity-70">
          Your rooms
        </p>
        <div aria-live="polite">
          {/* The total slides to its new value instead of snapping, so a
              tick reads as adding to the stay. */}
          <RollingMoney
            cents={total}
            className="font-heading text-[2rem] leading-none font-bold"
          />
          <p className="mt-1 text-sm font-semibold opacity-80">
            {chosen.length
              ? `${plural(chosen.length, "room")} · ${plural(nights, "night")} · sleeps ${sleeps}`
              : "Tick the rooms you want"}
          </p>
          <AnimatePresence initial={false}>
            {short && (
              <motion.div
                key="short"
                className="overflow-hidden"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2 }}
              >
                <p className="mt-3 rounded-xl bg-stub-ink/10 px-3 py-2 text-sm font-semibold">
                  These rooms sleep {sleeps}, and you are {guests}. Add a room.
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <button
          type="submit"
          disabled={ready && (!chosen.length || short)}
          className="inline-flex h-13 w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-stub-ink text-base font-bold text-chrome-foreground transition-transform duration-150 ease-out hover:-translate-y-0.5 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:translate-y-0"
        >
          Continue to book <ArrowRight className="size-5" />
        </button>
        <p className="text-xs font-semibold opacity-70">
          Each room takes up to the number of guests it sleeps. Prices are for
          the whole stay, in {PLATFORM_CURRENCY_NAME}.
        </p>
      </aside>
    </form>
  );
}
