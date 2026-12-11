"use client";

import { useState } from "react";
import {
  CalendarCheck,
  CalendarDays,
  CalendarPlus,
  CalendarX,
  ChevronDown,
  Pencil,
  Plus,
  Power,
  Trash2,
} from "lucide-react";

import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { FormField } from "@/components/common/form-field";
import { Reveal } from "@/components/itineraries/reveal";
import { useMutate } from "@/components/itineraries/use-mutate";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { api, unwrap } from "@/lib/api/client";
import { FIELD_TILE_COMPACT } from "@/lib/field-styles";
import { PLATFORM_CURRENCY_SYMBOL } from "@/lib/money";

type Panel = "edit" | "open" | "block" | "unblock" | null;

/** Dollars typed by the moderator to USD cents, or undefined when blank. */
function cents(dollars: string): number | undefined {
  if (dollars.trim() === "") return undefined;
  return Math.round(Number(dollars) * 100);
}

function whole(value: string): number | undefined {
  return value.trim() === "" ? undefined : Number(value);
}

/**
 * HTL-04 to HTL-06 for one room: edit beds, occupancy and price (new price
 * for new reservations only), open bookable dates, block or unblock nights,
 * deactivate or reactivate, delete if never reserved. The backend refuses
 * anything that would touch a reservation and says why.
 */
export function RoomActions({
  hotelId,
  room,
  today,
}: {
  hotelId: string;
  room: { id: string; name: string; isActive: boolean };
  today: string;
}) {
  const { run, pending } = useMutate();
  const [panel, setPanel] = useState<Panel>(null);
  const [edit, setEdit] = useState({ beds: "", occ: "", price: "" });
  const [range, setRange] = useState({ from: today, to: "" });
  const path = { id: hotelId, roomId: room.id };
  const toggle = (p: Panel) => setPanel((now) => (now === p ? null : p));

  async function saveEdit(e: React.FormEvent) {
    e.preventDefault();
    const ok = await run(
      () =>
        unwrap(
          api.PATCH("/api/hotels/{id}/rooms/{roomId}", {
            params: { path },
            body: {
              beds: whole(edit.beds),
              maxOccupancy: whole(edit.occ),
              pricePerNight: cents(edit.price),
            },
          }),
        ),
      `Room ${room.name} saved`,
    );
    if (ok) {
      setPanel(null);
      setEdit({ beds: "", occ: "", price: "" });
    }
  }

  function setActive(isActive: boolean) {
    return run(
      () =>
        unwrap(
          api.PATCH("/api/hotels/{id}/rooms/{roomId}", {
            params: { path },
            body: { isActive },
          }),
        ),
      isActive
        ? `Room ${room.name} is bookable again`
        : `Room ${room.name} deactivated`,
    );
  }

  async function saveRange(e: React.FormEvent) {
    e.preventDefault();
    const dates = { from: range.from, to: range.to };
    const ok = await run(
      () =>
        panel === "open"
          ? unwrap(
              api.POST("/api/hotels/{id}/rooms/{roomId}/availability", {
                params: { path },
                body: dates,
              }),
            )
          : unwrap(
              api.PATCH("/api/hotels/{id}/rooms/{roomId}/availability", {
                params: { path },
                body: panel === "block" ? { block: dates } : { unblock: dates },
              }),
            ),
      panel === "open"
        ? "Dates opened for booking"
        : panel === "block"
          ? "Nights blocked"
          : "Nights unblocked",
    );
    if (ok) setPanel(null);
  }

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap gap-1.5">
        <Button
          variant="outline"
          size="sm"
          aria-expanded={panel === "edit"}
          onClick={() => toggle("edit")}
        >
          <Pencil /> Edit
        </Button>
        {/* F19: Edit, plus one "Nights" menu for the three date actions. */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm">
              <CalendarDays /> Nights <ChevronDown className="opacity-60" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-52">
            <DropdownMenuItem onSelect={() => setPanel("open")}>
              <CalendarCheck /> Open dates for booking
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => setPanel("block")}>
              <CalendarX /> Block nights
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => setPanel("unblock")}>
              <CalendarPlus /> Unblock nights
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <span className="flex-1" aria-hidden />
        {room.isActive ? (
          <ConfirmDialog
            title={`Deactivate room ${room.name}?`}
            description="Travellers can no longer book it. Reservations it already has are kept, and you can reactivate it at any time."
            confirmLabel="Deactivate room"
            onConfirm={async () => {
              await setActive(false);
            }}
          >
            <Button variant="ghost" size="sm" disabled={pending}>
              <Power /> Deactivate
            </Button>
          </ConfirmDialog>
        ) : (
          <Button
            variant="ghost"
            size="sm"
            disabled={pending}
            onClick={() => setActive(true)}
          >
            <Power /> Reactivate
          </Button>
        )}
        <ConfirmDialog
          title={`Delete room ${room.name}?`}
          description="Only a room that was never reserved can be deleted. Deactivate it instead to keep its history."
          confirmLabel="Delete room"
          onConfirm={async () => {
            await run(
              () =>
                unwrap(
                  api.DELETE("/api/hotels/{id}/rooms/{roomId}", {
                    params: { path },
                  }),
                ),
              `Room ${room.name} deleted`,
            );
          }}
        >
          <Button variant="ghost" size="sm" className="text-destructive">
            <Trash2 /> Delete
          </Button>
        </ConfirmDialog>
      </div>

      <Reveal open={panel === "edit"}>
        <form
          onSubmit={saveEdit}
          className="grid grid-cols-3 gap-3 rounded-xl border border-dashed p-4"
        >
          <p className="col-span-3 text-sm text-muted-foreground">
            Fill in only what changes. A new price applies to new reservations.
          </p>
          <FormField label="Beds" htmlFor={`beds-${room.id}`}>
            <Input
              id={`beds-${room.id}`}
              type="number"
              min={1}
              value={edit.beds}
              onChange={(e) => setEdit({ ...edit, beds: e.target.value })}
              className={`${FIELD_TILE_COMPACT} tabular-nums`}
            />
          </FormField>
          <FormField label="Sleeps" htmlFor={`occ-${room.id}`}>
            <Input
              id={`occ-${room.id}`}
              type="number"
              min={1}
              value={edit.occ}
              onChange={(e) => setEdit({ ...edit, occ: e.target.value })}
              className={`${FIELD_TILE_COMPACT} tabular-nums`}
            />
          </FormField>
          <FormField
            label={`Per night (${PLATFORM_CURRENCY_SYMBOL})`}
            htmlFor={`price-${room.id}`}
          >
            <Input
              id={`price-${room.id}`}
              type="number"
              min={1}
              step="0.01"
              value={edit.price}
              onChange={(e) => setEdit({ ...edit, price: e.target.value })}
              className={`${FIELD_TILE_COMPACT} tabular-nums`}
            />
          </FormField>
          <div className="col-span-3 flex gap-2">
            <Button
              type="submit"
              size="sm"
              disabled={pending || (!edit.beds && !edit.occ && !edit.price)}
            >
              Save room
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setPanel(null)}
            >
              Cancel
            </Button>
          </div>
        </form>
      </Reveal>

      <Reveal
        open={panel === "open" || panel === "block" || panel === "unblock"}
      >
        <form
          onSubmit={saveRange}
          className="grid grid-cols-2 gap-3 rounded-xl border border-dashed p-4"
        >
          <p className="col-span-2 text-sm text-muted-foreground">
            {panel === "open"
              ? "Guests can book every night from the first date up to the last (not included)."
              : panel === "block"
                ? "Blocked nights drop out of search. Nights with a reservation cannot be blocked."
                : "Make blocked nights bookable again."}
          </p>
          <FormField label="From" htmlFor={`from-${room.id}`}>
            <Input
              id={`from-${room.id}`}
              type="date"
              value={range.from}
              onChange={(e) => setRange({ ...range, from: e.target.value })}
              required
              className={FIELD_TILE_COMPACT}
            />
          </FormField>
          <FormField label="Up to" htmlFor={`to-${room.id}`}>
            <Input
              id={`to-${room.id}`}
              type="date"
              min={range.from}
              value={range.to}
              onChange={(e) => setRange({ ...range, to: e.target.value })}
              required
              className={FIELD_TILE_COMPACT}
            />
          </FormField>
          <div className="col-span-2 flex gap-2">
            <Button
              type="submit"
              size="sm"
              disabled={pending || !range.from || !range.to}
            >
              {panel === "open"
                ? "Open these dates"
                : panel === "block"
                  ? "Block these nights"
                  : "Unblock these nights"}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setPanel(null)}
            >
              Cancel
            </Button>
          </div>
        </form>
      </Reveal>
    </div>
  );
}

/** HTL-03: a new room, unique name in the hotel, price in dollars. */
export function AddRoomForm({ hotelId }: { hotelId: string }) {
  const { run, pending } = useMutate();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({
    name: "",
    type: "Double",
    beds: "1",
    occ: "2",
    price: "",
  });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const ok = await run(
      () =>
        unwrap(
          api.POST("/api/hotels/{id}/rooms", {
            params: { path: { id: hotelId } },
            body: {
              name: f.name.trim(),
              type: f.type.trim(),
              beds: Number(f.beds),
              maxOccupancy: Number(f.occ),
              pricePerNight: cents(f.price) ?? 0,
            },
          }),
        ),
      `Room ${f.name.trim()} added. Open its dates next.`,
    );
    if (ok) {
      setOpen(false);
      setF({ ...f, name: "", price: "" });
    }
  }

  return (
    <div className="grid gap-3">
      <div>
        <Button onClick={() => setOpen((o) => !o)} aria-expanded={open}>
          <Plus /> Add a room
        </Button>
      </div>
      <Reveal open={open}>
        <form
          onSubmit={submit}
          className="grid grid-cols-2 gap-3 rounded-[20px] border bg-card p-5 text-card-foreground sm:grid-cols-[1fr_1.2fr_0.7fr_0.7fr_1fr_auto] sm:items-end"
        >
          <FormField label="Room number or name" htmlFor="r-name">
            <Input
              id="r-name"
              value={f.name}
              onChange={(e) => setF({ ...f, name: e.target.value })}
              required
              placeholder="101"
              className={FIELD_TILE_COMPACT}
            />
          </FormField>
          <FormField label="Type" htmlFor="r-type">
            <Input
              id="r-type"
              value={f.type}
              onChange={(e) => setF({ ...f, type: e.target.value })}
              required
              placeholder="Double"
              className={FIELD_TILE_COMPACT}
            />
          </FormField>
          <FormField label="Beds" htmlFor="r-beds">
            <Input
              id="r-beds"
              type="number"
              min={1}
              value={f.beds}
              onChange={(e) => setF({ ...f, beds: e.target.value })}
              className={`${FIELD_TILE_COMPACT} tabular-nums`}
            />
          </FormField>
          <FormField label="Sleeps" htmlFor="r-occ">
            <Input
              id="r-occ"
              type="number"
              min={1}
              value={f.occ}
              onChange={(e) => setF({ ...f, occ: e.target.value })}
              className={`${FIELD_TILE_COMPACT} tabular-nums`}
            />
          </FormField>
          <FormField
            label={`Per night (${PLATFORM_CURRENCY_SYMBOL})`}
            htmlFor="r-price"
          >
            <Input
              id="r-price"
              type="number"
              min={1}
              step="0.01"
              value={f.price}
              onChange={(e) => setF({ ...f, price: e.target.value })}
              required
              className={`${FIELD_TILE_COMPACT} tabular-nums`}
            />
          </FormField>
          <Button
            type="submit"
            disabled={pending || !f.name.trim() || !f.price}
            className="col-span-2 h-10 sm:col-span-1"
          >
            Add room
          </Button>
        </form>
      </Reveal>
    </div>
  );
}
