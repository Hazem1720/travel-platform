import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { EmptyState } from "@/components/common/empty-state";
import { PageHeader } from "@/components/common/page-header";
import { HotelBookingForm } from "@/components/hotels/hotel-booking-form";
import { Button } from "@/components/ui/button";
import { publicApi } from "@/lib/api/server";
import { requireUser } from "@/lib/auth/session";
import { plural, stayDate } from "@/lib/hotels/search";

// Rendering: Dynamic SSR (session, and the live rooms).
export const metadata: Metadata = { title: "Book your stay" };

type Params = Record<string, string | string[] | undefined>;

function one(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
}

function many(value: string | string[] | undefined): string[] {
  const list = Array.isArray(value) ? value : value ? [value] : [];
  return [...new Set(list.map((v) => v.trim()).filter(Boolean))];
}

/**
 * HTL-16 / HTL-18. Reached from "Continue to book" on a hotel's page with
 * ?hotel=&checkIn=&checkOut=&guests=&room=<id>&room=<id>. Travellers only:
 * guests are sent to log in and come back here with the same choice.
 */
export default async function BookHotelPage({
  searchParams,
}: PageProps<"/hotels/book">) {
  await requireUser(["user"]);
  const params: Params = await searchParams;
  const hotelId = one(params.hotel);
  const checkIn = one(params.checkIn);
  const checkOut = one(params.checkOut);
  const roomIds = many(params.room);
  const guests = Math.max(1, Number(one(params.guests)) || 1);
  if (!hotelId || !checkIn || !checkOut) notFound();

  const { data: hotel, response } = await publicApi.GET("/api/hotels/{id}", {
    params: { path: { id: hotelId }, query: { checkIn, checkOut } },
  });
  if (response.status === 404) notFound();

  const back = `/hotels/${hotelId}?${new URLSearchParams({
    checkIn,
    checkOut,
    guests: String(guests),
  })}#rooms`;
  // Still free for the whole stay, in the order they were ticked.
  const rooms = hotel
    ? roomIds
        .map((id) => hotel.availableRooms.find((r) => r.id === id))
        .filter((r) => r !== undefined)
    : [];
  const missing = !hotel || !roomIds.length || rooms.length < roomIds.length;

  return (
    <div className="space-y-8">
      <Button variant="ghost" size="sm" asChild className="-ml-2">
        <Link href={back}>
          <ArrowLeft /> Back to the rooms
        </Link>
      </Button>
      <PageHeader
        title="Book your stay"
        description={
          hotel
            ? `${hotel.name} · ${stayDate(checkIn)} to ${stayDate(checkOut)}. Say who sleeps in each room.`
            : "Say who sleeps in each room."
        }
      />

      {missing ? (
        <EmptyState
          livery
          title={
            roomIds.length
              ? "A room you chose is no longer free"
              : "No rooms chosen"
          }
          description="Someone may have booked it, or the dates changed. Go back to the hotel and pick from the rooms that are free now."
          action={
            <Button asChild>
              <Link href={back}>See the free rooms</Link>
            </Button>
          }
        />
      ) : (
        <HotelBookingForm
          hotel={{ id: hotel._id, name: hotel.name }}
          rooms={rooms}
          checkIn={checkIn}
          checkOut={checkOut}
          nights={rooms[0].nights}
          guests={guests}
        />
      )}
      {!missing && (
        <p className="text-sm text-muted-foreground">
          Check-in from {hotel.checkInTime}, check-out by {hotel.checkOutTime},
          local time. {plural(rooms.length, "room")} for{" "}
          {plural(rooms[0].nights, "night")}.
        </p>
      )}
    </div>
  );
}
