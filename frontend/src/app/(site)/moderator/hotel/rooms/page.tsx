import type { Metadata } from "next";
import { BedDouble } from "lucide-react";

import { EmptyState } from "@/components/common/empty-state";
import { FormField } from "@/components/common/form-field";
import { NativeSelect } from "@/components/common/native-select";
import { PageHeader } from "@/components/common/page-header";
import { Pagination } from "@/components/common/pagination";
import { NightStrip } from "@/components/moderator/night-strip";
import { AddRoomForm, RoomActions } from "@/components/moderator/room-actions";
import { Alert, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ApiError } from "@/lib/api/errors";
import { serverApi } from "@/lib/api/server";
import type { Schema } from "@/lib/api/types";
import { requireUser } from "@/lib/auth/session";
import { addDays } from "@/lib/hotels/search";
import { cn } from "@/lib/utils";
import { FIELD_TILE } from "@/lib/field-styles";

// Rendering: Dynamic SSR (session).
export const metadata: Metadata = { title: "Rooms" };

type Night = Schema<"RoomNightDto"> & { bookingStatus?: string };

// Each status keeps one colour everywhere: free is a pale aqua wash, booked
// is airline teal, a hold awaiting payment is mustard, blocked is the warning
// tint, and closed nights are bare paper with a dashed edge.
// F17: each status has a mark as well as a colour, so it reads without
// colour vision (and in print).
const STATUS: Record<string, { cell: string; label: string; mark: string }> = {
  Available: { cell: "bg-secondary", label: "Free", mark: "" },
  Booked: {
    cell: "bg-primary text-primary-foreground",
    label: "Booked",
    mark: "B",
  },
  Held: {
    cell: "bg-accent text-accent-foreground",
    label: "Held, awaiting payment",
    mark: "H",
  },
  Blocked: {
    cell: "bg-warning/45 text-foreground",
    label: "Blocked",
    mark: "×",
  },
  Unavailable: {
    cell: "border border-dashed border-border bg-transparent text-muted-foreground",
    label: "Not open for booking",
    mark: "–",
  },
};

function kind(n: Night): keyof typeof STATUS {
  if (n.status === "Booked" && n.bookingStatus === "PendingPayment") {
    return "Held";
  }
  return n.status;
}

const weekday = (d: string) =>
  new Intl.DateTimeFormat("en-GB", {
    weekday: "narrow",
    timeZone: "UTC",
  }).format(new Date(`${d}T00:00:00Z`));

/**
 * HTL-03 to HTL-08: every room of my hotel with its nights for a chosen
 * range (Free, Booked with reference, Held, Blocked, Not open), and the
 * actions to add, edit, open, block, deactivate or delete rooms.
 */
export default async function RoomsPage({
  searchParams,
}: PageProps<"/moderator/hotel/rooms">) {
  const user = await requireUser(["hotel_moderator"]);
  const hotelId = user.assignedProviderId;
  const params = await searchParams;
  const today = new Date().toISOString().slice(0, 10);
  const from = /^\d{4}-\d{2}-\d{2}$/.test(String(params.from ?? ""))
    ? String(params.from)
    : today;
  const nights = [7, 14, 21, 31].includes(Number(params.nights))
    ? Number(params.nights)
    : 14;
  const page = Math.max(1, Number(params.page) || 1);

  if (!hotelId) {
    return (
      <EmptyState
        livery
        title="No hotel is linked to your account"
        description="Ask an admin to link your moderator account to its hotel."
      />
    );
  }

  const api = await serverApi();
  const { data, error, response } = await api.GET(
    "/api/hotels/{id}/availability",
    {
      params: {
        path: { id: hotelId },
        query: { from, to: addDays(from, nights), page },
      },
    },
  );
  const apiError = response.ok ? null : new ApiError(response.status, error);
  const rooms = data?.data ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Rooms"
        description="Each room's nights at a glance. Open dates to make a room bookable; block nights you cannot sell."
      />

      <AddRoomForm hotelId={hotelId} />

      <form
        method="get"
        className="flex flex-wrap items-end gap-3 rounded-[20px] border bg-card p-4 sm:p-5"
      >
        <FormField label="From" htmlFor="from">
          <Input
            id="from"
            name="from"
            type="date"
            defaultValue={from}
            className={FIELD_TILE}
          />
        </FormField>
        <FormField label="Show" htmlFor="nights">
          <NativeSelect
            id="nights"
            name="nights"
            defaultValue={String(nights)}
            className={FIELD_TILE}
          >
            {[7, 14, 21, 31].map((n) => (
              <option key={n} value={n}>
                {n} nights
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <Button type="submit" className="h-11 rounded-xl px-5 font-bold">
          Show
        </Button>
        <ul className="ml-auto flex flex-wrap gap-x-4 gap-y-1 text-sm">
          {Object.values(STATUS).map((s) => (
            <li key={s.label} className="flex items-center gap-1.5">
              <span
                aria-hidden
                className={cn(
                  "grid size-4 place-items-center rounded font-mono text-[11px] leading-none font-bold",
                  s.cell,
                )}
              >
                {s.mark}
              </span>
              {s.label}
            </li>
          ))}
        </ul>
      </form>

      {apiError && (
        <Alert variant="destructive">
          <AlertTitle>{apiError.message}</AlertTitle>
        </Alert>
      )}

      {data && rooms.length === 0 && (
        <EmptyState
          icon={BedDouble}
          title="No rooms yet"
          description="Add your first room above, then open the dates it can be booked."
        />
      )}

      <ul className="grid gap-4">
        {rooms.map((room) => (
          <li
            key={room.id}
            className="grid gap-4 rounded-[20px] border bg-card p-5 text-card-foreground"
          >
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h2 className="font-sans text-lg font-bold tracking-normal">
                {room.type}
              </h2>
              <span className="font-mono text-xs font-semibold tracking-[0.1em] text-muted-foreground uppercase">
                Room {room.name}
              </span>
              {!room.isActive && <Badge variant="secondary">Deactivated</Badge>}
            </div>

            <NightStrip
              roomName={room.name}
              from={from}
              nights={(room.nights as Night[]).map((n) => {
                const st = STATUS[kind(n)];
                return {
                  date: n.date,
                  weekday: weekday(n.date),
                  day: n.date.slice(8, 10),
                  label: st.label,
                  cell: st.cell,
                  mark: st.mark,
                  reference: n.reference ?? null,
                };
              })}
            />

            <RoomActions
              hotelId={hotelId}
              room={{ id: room.id, name: room.name, isActive: room.isActive }}
              today={today}
            />
          </li>
        ))}
      </ul>

      {data && (
        <Pagination
          page={data.meta.page}
          totalPages={data.meta.totalPages}
          href={(p) =>
            `/moderator/hotel/rooms?${new URLSearchParams({
              from,
              nights: String(nights),
              ...(p > 1 ? { page: String(p) } : {}),
            })}`
          }
        />
      )}
    </div>
  );
}
