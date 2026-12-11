import Link from "next/link";
import { ArrowRight, Clock, DoorOpen, MapPin } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { Schema } from "@/lib/api/types";
import { amenityLabel, plural } from "@/lib/hotels/search";
import { formatCents } from "@/lib/money";

import { GuestRating, HotelPhoto, StarClass } from "./hotel-bits";

type HotelResult = Schema<"HotelSearchResultDto">;

/**
 * One search result (HTL-11, HTL-12), cut like the flight tickets: the hotel
 * on the paper, the price on a perforated stub. The price is the cheapest
 * room free for the whole stay.
 */
export function HotelCard({
  hotel,
  place,
  nights,
  href,
}: {
  hotel: HotelResult;
  place: string;
  nights: number;
  href: string;
}) {
  const amenities = hotel.amenities.slice(0, 4);
  const more = hotel.amenities.length - amenities.length;
  return (
    <Card className="gap-0 overflow-hidden rounded-[22px] border-transparent py-0 shadow-[0_18px_30px_-26px_color-mix(in_oklch,var(--shadow-ink),transparent_35%)] transition-[translate,box-shadow] duration-500 hover:-translate-y-0.5">
      <CardContent className="grid p-0 md:grid-cols-[minmax(0,1.7fr)_minmax(220px,1fr)]">
        <div className="relative grid gap-0 sm:grid-cols-[180px_minmax(0,1fr)] md:ticket-notch md:[--notch-x:100%]">
          <Link
            href={href}
            tabIndex={-1}
            aria-hidden
            className="block h-40 sm:h-auto sm:min-h-full"
          >
            <HotelPhoto cityId={hotel.cityId} src={hotel.images[0]} />
          </Link>
          <div className="relative grid content-start gap-3 p-5 pt-6">
            <div
              aria-hidden
              className="absolute inset-x-0 top-0 h-1.5 livery-band sm:hidden"
            />
            <div className="space-y-1">
              <StarClass stars={hotel.starClass} />
              <h3 className="font-sans text-xl leading-snug font-bold tracking-normal">
                <Link href={href} className="hover:underline">
                  {hotel.name}
                </Link>
              </h3>
              <p className="flex items-start gap-1.5 text-sm text-muted-foreground">
                <MapPin className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                <span>
                  {hotel.address}, {place}
                </span>
              </p>
            </div>
            <GuestRating
              average={hotel.ratingAverage}
              count={hotel.ratingCount}
            />
            {amenities.length > 0 && (
              <ul className="flex flex-wrap gap-1.5" aria-label="Amenities">
                {amenities.map((a) => (
                  <li key={a}>
                    <Badge variant="secondary">{amenityLabel(a)}</Badge>
                  </li>
                ))}
                {more > 0 && (
                  <li>
                    <Badge variant="outline">+{more} more</Badge>
                  </li>
                )}
              </ul>
            )}
            <p className="flex items-center gap-1.5 font-mono text-xs font-semibold tracking-[0.06em] text-muted-foreground uppercase">
              <Clock className="size-3.5" aria-hidden />
              In {hotel.checkInTime} · Out {hotel.checkOutTime}
            </p>
          </div>
        </div>

        <div className="relative grid content-between gap-4 bg-muted p-5 before:absolute before:inset-x-5 before:top-0 before:border-t-2 before:border-dashed before:border-border md:ticket-notch md:[--notch-x:0] md:before:inset-x-auto md:before:inset-y-5 md:before:left-0 md:before:border-t-0 md:before:border-l-2">
          <div>
            <p className="font-mono text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
              Rooms from
            </p>
            <p className="font-heading text-[1.9rem] leading-none font-extrabold tabular-nums">
              {formatCents(hotel.fromPricePerNight)}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              per night ·{" "}
              <span className="font-semibold text-foreground">
                {formatCents(hotel.fromPricePerNight * nights)}
              </span>{" "}
              for {plural(nights, "night")}
            </p>
          </div>
          <p className="flex items-center gap-1.5 text-sm font-semibold">
            <DoorOpen className="size-4 text-primary" aria-hidden />
            {plural(hotel.freeRoomCount, "room")} free for your dates
          </p>
          <Button variant="accent" className="w-full font-bold" asChild>
            <Link href={href}>
              See rooms <ArrowRight />
            </Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
