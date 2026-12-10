import type { Metadata } from "next";
import Link from "next/link";
import { BedDouble, ClipboardList, Eye, MapPin } from "lucide-react";

import { EmptyState } from "@/components/common/empty-state";
import { GuestRating, StarClass } from "@/components/hotels/hotel-bits";
import {
  HotelPhotos,
  HotelPolicies,
  HotelProfileForm,
} from "@/components/moderator/hotel-profile";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { serverApi } from "@/lib/api/server";
import { requireUser } from "@/lib/auth/session";
import { countryOf, loadPlaces, placeName } from "@/lib/hotels/places";

// Rendering: Dynamic SSR (session).
export const metadata: Metadata = { title: "My hotel" };

/**
 * HTL-01, HTL-09, HTL-10: the hotel moderator's own hotel. Its card on a
 * teal band with the way to rooms and reservations, then the profile,
 * photos and policies, each saved on its own.
 */
export default async function MyHotelPage() {
  const user = await requireUser(["hotel_moderator"]);
  const hotelId = user.assignedProviderId;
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
  const [{ data: hotel }, places] = await Promise.all([
    api.GET("/api/hotels/{id}", { params: { path: { id: hotelId } } }),
    loadPlaces(),
  ]);
  if (!hotel) {
    return (
      <EmptyState
        livery
        title="Your hotel is not available"
        description="It may have been deactivated by an admin. Ask them to reactivate it."
      />
    );
  }

  const cities = places.flatMap((c) =>
    c.cities.map((city) => ({
      id: city.id,
      name: `${city.name}, ${c.name}`,
      countryCode: c.code,
    })),
  );
  const city = placeName(places, hotel.cityId) ?? hotel.cityId;
  const country = countryOf(places, hotel.cityId) ?? hotel.countryCode;
  const editable = {
    ...hotel,
    cancellationTiers: hotel.cancellationTiers ?? [],
  };

  return (
    <div className="space-y-6">
      <header className="overflow-hidden rounded-[22px] chrome-scope bg-chrome text-chrome-foreground">
        <div className="flex flex-wrap items-end gap-x-6 gap-y-4 px-6 pt-7 pb-8 sm:px-8">
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-3">
              <StarClass stars={hotel.starClass} className="text-accent" />
              <Badge variant={hotel.isActive ? "success" : "destructive"}>
                {hotel.isActive ? "Listed in search" : "Deactivated"}
              </Badge>
            </div>
            <h1 className="text-[clamp(1.8rem,3.4vw,2.9rem)] leading-[1.05] font-extrabold text-balance">
              {hotel.name}
            </h1>
            <p className="flex items-center gap-1.5 font-semibold text-chrome-muted">
              <MapPin className="size-4" aria-hidden />
              {hotel.address}, {city}, {country}
            </p>
            <GuestRating
              average={hotel.ratingAverage}
              count={hotel.ratingCount}
              className="[&_span:last-child]:text-chrome-muted"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild>
              <Link href="/moderator/hotel/rooms">
                <BedDouble /> Rooms
              </Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/moderator/hotel/bookings">
                <ClipboardList /> Reservations
              </Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href={`/hotels/${hotel._id}`}>
                <Eye /> Guest view
              </Link>
            </Button>
          </div>
        </div>
        <div aria-hidden className="h-2.5 livery-band" />
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:items-start">
        <HotelProfileForm hotel={editable} cities={cities} />
        <div className="grid gap-6">
          <HotelPhotos hotel={editable} />
          <HotelPolicies hotel={editable} />
        </div>
      </div>
    </div>
  );
}
