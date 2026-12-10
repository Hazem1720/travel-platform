import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowDown,
  ArrowLeft,
  CalendarSearch,
  Check,
  MapPin,
  Star,
} from "lucide-react";

import { EmptyState } from "@/components/common/empty-state";
import { FormField } from "@/components/common/form-field";
import { Pagination } from "@/components/common/pagination";
import {
  GuestRating,
  HotelPhoto,
  StarClass,
} from "@/components/hotels/hotel-bits";
import { RoomPicker } from "@/components/hotels/room-picker";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ApiError } from "@/lib/api/errors";
import { publicApi } from "@/lib/api/server";
import type { Schema } from "@/lib/api/types";
import { routeBars } from "@/lib/barcode";
import { countryOf, loadPlaces, placeName } from "@/lib/hotels/places";
import {
  amenityLabel,
  parseHotelSearch,
  plural,
  roomsForGroup,
  stayDate,
  stayParams,
} from "@/lib/hotels/search";
import { formatCents } from "@/lib/money";

// Rendering: Dynamic SSR: the free rooms change with every booking.

type HotelDetails = Schema<"HotelDetailsDto">;

const label =
  "font-mono text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase";

// Field tiles, as in the filter bar (DESIGN.md, Inputs: Field tile).
const tile =
  "h-11 rounded-xl border-transparent bg-muted px-4 font-semibold shadow-none dark:bg-muted";

// The four ruled cells: two by two on phones, one row from `sm`.
const CELL_EDGES = [
  "pl-0",
  "border-l",
  "max-sm:border-t max-sm:pl-0 sm:border-l",
  "border-l max-sm:border-t",
];

async function loadHotel(
  id: string,
  checkIn: string,
  checkOut: string,
): Promise<{ hotel: HotelDetails; datesError: ApiError | null }> {
  const withDates = Boolean(checkIn && checkOut);
  const { data, error, response } = await publicApi.GET("/api/hotels/{id}", {
    params: {
      path: { id },
      query: withDates ? { checkIn, checkOut } : {},
    },
  });
  if (response.ok && data) return { hotel: data, datesError: null };
  if (response.status === 404) notFound();
  // Bad dates (in the past, check-out first): show the hotel without rooms
  // and say why, instead of failing the whole page.
  if (withDates && response.status === 400) {
    const again = await publicApi.GET("/api/hotels/{id}", {
      params: { path: { id } },
    });
    if (again.data) {
      return {
        hotel: again.data,
        datesError: new ApiError(response.status, error),
      };
    }
  }
  notFound();
}

/**
 * GEN-05: one page of the hotel's reviews, newest first, 10 at a time. Null
 * when the call fails, and the page falls back to the latest reviews that
 * come with the hotel.
 */
async function loadReviews(id: string, page: number) {
  const { data } = await publicApi.GET("/api/hotels/{id}/reviews", {
    params: { path: { id }, query: { page, limit: 10 } },
  });
  return data ?? null;
}

export async function generateMetadata({
  params,
}: PageProps<"/hotels/[id]">): Promise<Metadata> {
  const { id } = await params;
  const { data } = await publicApi.GET("/api/hotels/{id}", {
    params: { path: { id } },
  });
  return { title: data?.name ?? "Hotel" };
}

/** HTL-02, HTL-15: everything about one hotel, then pick rooms to book. */
export default async function HotelDetailsPage({
  params,
  searchParams,
}: PageProps<"/hotels/[id]">) {
  const { id } = await params;
  const query = await searchParams;
  const stay = parseHotelSearch(query);
  const asked = Number(
    Array.isArray(query.reviewsPage) ? query.reviewsPage[0] : query.reviewsPage,
  );
  const reviewsPage = Number.isInteger(asked) && asked > 1 ? asked : 1;
  const [{ hotel, datesError }, countries, reviewPage] = await Promise.all([
    loadHotel(id, stay.checkIn, stay.checkOut),
    loadPlaces(),
    loadReviews(id, reviewsPage),
  ]);
  const reviews = reviewPage?.data ?? hotel.reviews;
  const reviewsHref = (page: number) => {
    const q = stayParams(stay);
    if (page > 1) q.set("reviewsPage", String(page));
    return `/hotels/${id}?${q}`;
  };
  const today = new Date().toISOString().slice(0, 10);
  const city = placeName(countries, hotel.cityId) ?? hotel.cityId;
  const country = countryOf(countries, hotel.cityId) ?? hotel.countryCode;
  const dated = Boolean(hotel.checkIn && hotel.checkOut);
  const rooms = hotel.availableRooms;
  const nights = rooms[0]?.nights ?? 0;
  // The same "from" price as the search results: the cheapest room that can
  // take this group. If none can on its own terms, any free room's price.
  const fitting = roomsForGroup(rooms, stay.guests, stay.rooms);
  const priced = fitting.length ? fitting : rooms;
  const cheapest = priced.length
    ? Math.min(...priced.map((r) => r.pricePerNight))
    : null;
  const tiers = [...hotel.cancellationTiers].sort(
    (a, b) => b.daysBefore - a.daysBefore,
  );
  const photos = hotel.images;
  const backHref = `/hotels?${new URLSearchParams({
    where: hotel.cityId,
    ...Object.fromEntries(stayParams(stay)),
  })}`;

  return (
    <div className="space-y-8">
      <Button variant="ghost" size="sm" asChild className="-ml-2">
        <Link href={backHref}>
          <ArrowLeft /> Hotels in {city}
        </Link>
      </Button>

      {/* The hotel as a pass: photo, name and the house rules on the paper,
          the price on the stub. */}
      <div className="grid drop-shadow-[0_24px_30px_color-mix(in_oklch,var(--shadow-ink),transparent_84%)] lg:grid-cols-[minmax(0,1fr)_260px]">
        <div className="relative overflow-hidden rounded-t-[22px] bg-card text-card-foreground lg:rounded-l-[22px] lg:rounded-tr-none lg:ticket-notch lg:[--notch-x:100%]">
          <div
            aria-hidden
            className="absolute inset-x-0 top-0 z-10 h-2 livery-band"
          />
          <div className="grid md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.3fr)]">
            <div className="h-56 md:h-auto md:min-h-72">
              <HotelPhoto cityId={hotel.cityId} src={photos[0]} size="lg" />
            </div>
            <div className="grid content-between gap-5 px-5 pt-7 pb-5 sm:px-7">
              <div className="space-y-2">
                <StarClass stars={hotel.starClass} />
                <h1 className="text-[clamp(1.8rem,3.4vw,2.9rem)] leading-[1.05] font-extrabold text-balance">
                  {hotel.name}
                </h1>
                <p className="flex items-start gap-1.5 font-semibold text-muted-foreground">
                  <MapPin className="mt-1 size-4 shrink-0" aria-hidden />
                  {hotel.address}, {city}, {country}
                </p>
                <GuestRating
                  average={hotel.ratingAverage}
                  count={hotel.ratingCount}
                />
              </div>
              <dl className="grid grid-cols-2 border-t border-dashed sm:grid-cols-4">
                {[
                  { l: "Check-in", v: `from ${hotel.checkInTime}` },
                  { l: "Check-out", v: `by ${hotel.checkOutTime}` },
                  {
                    l: "Your stay",
                    v: dated ? plural(nights || 0, "night") : "No dates",
                  },
                  { l: "Guests", v: String(stay.guests) },
                ].map((c, i) => (
                  <div
                    key={c.l}
                    className={`grid gap-1 px-3 pt-4 ${CELL_EDGES[i]}`}
                  >
                    <dt className={label}>{c.l}</dt>
                    <dd className="text-lg font-bold">{c.v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>
        <div className="relative grid content-between gap-6 rounded-b-[22px] bg-accent p-6 text-accent-foreground before:absolute before:inset-x-6 before:top-0 before:border-t-[2.5px] before:border-dashed before:border-current/30 lg:rounded-l-none lg:rounded-r-[22px] lg:ticket-notch lg:[--notch-x:0] lg:before:inset-x-auto lg:before:inset-y-6 lg:before:left-0 lg:before:border-t-0 lg:before:border-l-[2.5px]">
          <div>
            <p className="font-mono text-[11px] font-semibold tracking-[0.12em] uppercase opacity-70">
              {cheapest !== null ? "Rooms from" : "Your dates"}
            </p>
            {cheapest !== null ? (
              <>
                <p className="font-heading text-[2rem] leading-none font-extrabold tabular-nums">
                  {formatCents(cheapest)}
                </p>
                <p className="mt-1 text-sm font-semibold opacity-80">
                  per night, {plural(rooms.length, "room")} free
                </p>
              </>
            ) : (
              <p className="mt-1 text-lg leading-snug font-bold">
                {dated
                  ? "Nothing free for these dates"
                  : "Pick dates to see the free rooms"}
              </p>
            )}
            {dated && (
              <p className="mt-2 text-sm font-semibold opacity-75">
                {stayDate(hotel.checkIn!)} to {stayDate(hotel.checkOut!)}
              </p>
            )}
          </div>
          <div
            aria-hidden
            className="hidden h-12 items-stretch gap-0.5 lg:flex"
          >
            {routeBars(hotel._id, 40).map((w, i) => (
              <i
                key={i}
                className="block rounded-[1px] bg-current"
                style={{ width: w }}
              />
            ))}
          </div>
          <Link
            href="#rooms"
            className="inline-flex h-13 w-full items-center justify-center gap-2 rounded-2xl bg-stub-ink text-base font-bold text-chrome-foreground transition-transform hover:-translate-y-0.5"
          >
            {dated ? "Choose rooms" : "Check dates"}{" "}
            <ArrowDown className="size-5" />
          </Link>
        </div>
      </div>

      {photos.length > 1 && (
        <section
          aria-label="Photos"
          className="grid grid-cols-2 gap-3 sm:grid-cols-4"
        >
          {photos.slice(1, 9).map((src) => (
            <div key={src} className="aspect-[4/3] overflow-hidden rounded-2xl">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={src}
                alt=""
                loading="lazy"
                className="size-full object-cover"
              />
            </div>
          ))}
        </section>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <section
          aria-labelledby="about-title"
          className="rounded-[20px] border bg-card p-6 text-card-foreground"
        >
          <h2 id="about-title" className="text-xl leading-tight font-extrabold">
            About the hotel
          </h2>
          <p className="mt-3 text-pretty text-muted-foreground">
            {hotel.description ||
              "The hotel has not written a description yet."}
          </p>
          <h3 className={`${label} mt-6`}>Amenities</h3>
          {hotel.amenities.length ? (
            <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-3">
              {hotel.amenities.map((a) => (
                <li key={a} className="flex items-center gap-2 font-semibold">
                  <Check className="size-4 shrink-0 text-primary" aria-hidden />
                  {amenityLabel(a)}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-muted-foreground">
              No amenities listed.
            </p>
          )}
        </section>

        <section
          aria-labelledby="policy-title"
          className="rounded-[20px] border bg-card p-6 text-card-foreground"
        >
          <h2
            id="policy-title"
            className="text-xl leading-tight font-extrabold"
          >
            Cancellation policy
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Refund of the whole stay when you cancel, by days before check-in.
          </p>
          {tiers.length ? (
            <ul className="mt-4 divide-y divide-dashed border-y border-dashed text-sm">
              {tiers.map((tier) => (
                <li
                  key={tier.daysBefore}
                  className="flex items-center justify-between py-2.5"
                >
                  <span>
                    {tier.daysBefore === 0
                      ? "Up to check-in day"
                      : `${tier.daysBefore}+ day${tier.daysBefore === 1 ? "" : "s"} before`}
                  </span>
                  <span className="font-mono font-bold tabular-nums">
                    {tier.refundPercent}% back
                  </span>
                </li>
              ))}
              {tiers.at(-1)?.daysBefore !== 0 && (
                <li className="flex justify-between py-2.5 text-muted-foreground">
                  <span>Later than that</span>
                  <span className="font-mono">No refund</span>
                </li>
              )}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-muted-foreground">
              This hotel gives no refund on cancellation.
            </p>
          )}
        </section>
      </div>

      <section
        id="rooms"
        aria-labelledby="rooms-title"
        className="scroll-mt-24 space-y-4"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2
            id="rooms-title"
            className="text-[clamp(1.5rem,2.6vw,2rem)] font-extrabold"
          >
            Rooms
          </h2>
          {dated && (
            <p className="text-sm text-muted-foreground">
              Free every night, {stayDate(hotel.checkIn!)} to{" "}
              {stayDate(hotel.checkOut!)}
            </p>
          )}
        </div>

        {datesError && (
          <Alert variant="destructive">
            <AlertTitle>Those dates do not work</AlertTitle>
            <AlertDescription>
              {Object.values(datesError.fieldErrors).flat()[0] ??
                datesError.message}
            </AlertDescription>
          </Alert>
        )}

        <DatesForm
          hotelId={hotel._id}
          stay={stay}
          today={today}
          compact={dated}
        />

        {dated &&
          (rooms.length ? (
            <RoomPicker
              hotelId={hotel._id}
              rooms={rooms}
              checkIn={hotel.checkIn!}
              checkOut={hotel.checkOut!}
              guests={stay.guests}
            />
          ) : (
            <EmptyState
              title="No rooms free for these dates"
              description="Every room is booked or closed on at least one of your nights. Try other dates."
            />
          ))}
      </section>

      <section aria-labelledby="reviews-title" className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2
            id="reviews-title"
            className="text-[clamp(1.5rem,2.6vw,2rem)] font-extrabold"
          >
            Guest reviews
          </h2>
          <GuestRating
            average={hotel.ratingAverage}
            count={hotel.ratingCount}
          />
        </div>
        {reviews.length ? (
          <ul className="grid gap-4 md:grid-cols-2">
            {reviews.map((review) => (
              <li
                key={review._id}
                className="grid gap-3 rounded-[20px] border bg-card p-5 text-card-foreground"
              >
                <div className="flex items-center justify-between gap-3">
                  <span
                    className="inline-flex gap-0.5 text-accent"
                    role="img"
                    aria-label={`Rated ${review.rating} out of 5`}
                  >
                    {Array.from({ length: 5 }, (_, i) => (
                      <Star
                        key={i}
                        aria-hidden
                        className={`size-4 ${i < review.rating ? "fill-current" : "text-border"}`}
                      />
                    ))}
                  </span>
                  <time
                    dateTime={review.createdAt}
                    className="font-mono text-xs font-semibold text-muted-foreground uppercase"
                  >
                    {new Intl.DateTimeFormat("en-GB", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    }).format(new Date(review.createdAt))}
                  </time>
                </div>
                <p className="text-pretty">
                  {review.text || (
                    <span className="text-muted-foreground">
                      Rated without a written review.
                    </span>
                  )}
                </p>
                <p className="text-sm font-semibold text-muted-foreground">
                  {review.author.name}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            title={reviewsPage > 1 ? "No more reviews" : "No reviews yet"}
            description={
              reviewsPage > 1 ? (
                <Link
                  href={reviewsHref(1)}
                  className="underline underline-offset-4"
                >
                  Back to the newest reviews
                </Link>
              ) : (
                "Guests can review the hotel after their stay."
              )
            }
          />
        )}
        {reviewPage && (
          <Pagination
            page={reviewPage.meta.page}
            totalPages={reviewPage.meta.totalPages}
            href={reviewsHref}
            label="Review pages"
          />
        )}
      </section>
    </div>
  );
}

/** Pick or change the dates: a GET form back to this page. */
function DatesForm({
  hotelId,
  stay,
  today,
  compact,
}: {
  hotelId: string;
  stay: ReturnType<typeof parseHotelSearch>;
  today: string;
  compact: boolean;
}) {
  return (
    <form
      action={`/hotels/${hotelId}`}
      method="get"
      className={`grid grid-cols-2 gap-x-3 gap-y-4 rounded-[20px] bg-card p-4 text-card-foreground sm:p-5 lg:grid-cols-[1fr_1fr_0.6fr_0.6fr_auto] lg:items-end lg:gap-4 ${compact ? "border" : "border-2 border-dashed"}`}
    >
      {!compact && (
        <p className="col-span-2 flex items-center gap-2 font-bold lg:col-span-5">
          <CalendarSearch className="size-5 text-primary" aria-hidden />
          Choose your dates to see which rooms are free.
        </p>
      )}
      <FormField label="Check-in" htmlFor="stayCheckIn">
        <Input
          id="stayCheckIn"
          name="checkIn"
          type="date"
          min={today}
          defaultValue={stay.checkIn}
          required
          className={tile}
        />
      </FormField>
      <FormField label="Check-out" htmlFor="stayCheckOut">
        <Input
          id="stayCheckOut"
          name="checkOut"
          type="date"
          min={stay.checkIn || today}
          defaultValue={stay.checkOut}
          required
          className={tile}
        />
      </FormField>
      <FormField label="Guests" htmlFor="stayGuests">
        <Input
          id="stayGuests"
          name="guests"
          type="number"
          min={1}
          max={50}
          defaultValue={stay.guests}
          className={`${tile} tabular-nums`}
        />
      </FormField>
      <FormField label="Rooms" htmlFor="stayRooms">
        <Input
          id="stayRooms"
          name="rooms"
          type="number"
          min={1}
          max={20}
          defaultValue={stay.rooms}
          className={`${tile} tabular-nums`}
        />
      </FormField>
      <Button
        type="submit"
        className="col-span-2 h-11 rounded-xl px-5 font-bold lg:col-span-1"
      >
        {compact ? "Update" : "Check availability"}
      </Button>
    </form>
  );
}
