import Link from "next/link";
import { ArrowRight } from "lucide-react";

import {
  GuestRating,
  HotelPhoto,
  StarClass,
} from "@/components/hotels/hotel-bits";
import type { Schema } from "@/lib/api/types";
import { formatCents } from "@/lib/money";
import { cn } from "@/lib/utils";

type HotelResult = Schema<"HotelSearchResultDto">;

/**
 * One hotel on the homepage, cut like the destination postcards: the photo
 * over a ticket stub with the stars, name, city, guest rating and the
 * cheapest room's nightly price. Links to the hotel page.
 * `onChrome`: the card sits on the teal "Places to stay" band, so a hotel
 * with no photo gets the deeper teal stamp (the band's own teal would swallow
 * it) and hover rings in mustard (a teal ring would not show on teal).
 */
export function StayCard({
  hotel,
  city,
  onChrome = false,
}: {
  hotel: HotelResult;
  city: string;
  onChrome?: boolean;
}) {
  // Without a photo the placeholder already names the city, smaller.
  const photo = hotel.images[0];
  return (
    <Link
      href={`/hotels/${hotel.id}`}
      className={cn(
        "group flex h-full flex-col overflow-hidden rounded-[22px] bg-card text-card-foreground ring-1 ring-border transition-[box-shadow] duration-200 outline-none focus-visible:ring-2 focus-visible:ring-ring [@media(hover:hover)_and_(pointer:fine)]:hover:ring-2 [@media(hover:hover)_and_(pointer:fine)]:hover:ring-primary dark:[@media(hover:hover)_and_(pointer:fine)]:hover:ring-accent",
        onChrome &&
          "focus-visible:ring-accent [@media(hover:hover)_and_(pointer:fine)]:hover:ring-accent",
      )}
    >
      <span
        className={cn(
          "relative block overflow-hidden",
          photo ? "aspect-[4/3]" : "aspect-[16/9]",
        )}
      >
        <HotelPhoto
          cityId={hotel.cityId}
          src={photo}
          className={cn(
            "size-full transition-transform duration-500 ease-out [@media(hover:hover)_and_(pointer:fine)]:group-hover:scale-[1.04]",
            onChrome && "bg-chrome-deep",
          )}
        />
      </span>
      <span className="flex flex-1 flex-col gap-2 border-t-[2.5px] border-dashed border-border px-5 pt-4 pb-5">
        <StarClass stars={hotel.starClass} />
        <span className="text-lg leading-snug font-bold">{hotel.name}</span>
        <span
          className={cn(
            "font-mono text-xs font-semibold tracking-[0.08em] text-muted-foreground uppercase",
            !photo && "sr-only",
          )}
        >
          {city}
        </span>
        <GuestRating average={hotel.ratingAverage} count={hotel.ratingCount} />
        <span className="mt-auto flex items-end justify-between gap-3 pt-2">
          <span>
            <span className="block text-sm text-muted-foreground">
              Rooms from
            </span>
            <span className="font-heading text-[1.6rem] leading-none font-bold tabular-nums">
              {formatCents(hotel.fromPricePerNight)}
            </span>
            <span className="text-sm text-muted-foreground"> a night</span>
          </span>
          <ArrowRight
            aria-hidden
            className="size-5 shrink-0 text-primary transition-transform duration-200 ease-out group-focus-visible:translate-x-1 dark:text-accent [@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-x-1"
          />
        </span>
      </span>
    </Link>
  );
}
