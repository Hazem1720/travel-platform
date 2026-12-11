import Link from "next/link";
import { ArrowRight, BedDouble, Coins, PlaneLanding } from "lucide-react";

import { BoardingPassSearch } from "@/components/home/boarding-pass-search";
import { DestinationPostcards } from "@/components/home/destination-postcards";
import { PlannerDemo } from "@/components/home/planner-demo";
import { StayCard } from "@/components/home/stay-card";
import { PostCard } from "@/components/blog/post-card";
import { TripCard } from "@/components/itineraries/trip-card";
import { FadeIn, Stagger, StaggerItem } from "@/components/motion";
import { Button } from "@/components/ui/button";
import { publicApi } from "@/lib/api/server";
import type { Schema } from "@/lib/api/types";
import type { PostPage, PostSummary } from "@/lib/blog";
import { DESTINATIONS } from "@/lib/destinations";
import {
  cityName,
  initials,
  tripCode,
  tripDate,
  type PublicTripPage,
} from "@/lib/itineraries/public";
import { SITE } from "@/lib/site";

// Rendering: ISR, regenerated at most every 5 minutes, for the newest
// shared trips, the hotels to stay at and the newest stories. Everything else here is the same for every visitor; clocks,
// dates and animations run in the browser. `next build` runs without the
// backend, so those sections fall back to a link until the first
// regeneration.
export const revalidate = 300;

const PLAN_POINTS = [
  {
    icon: PlaneLanding,
    chip: "bg-primary text-primary-foreground",
    title: "Flights land on the right day",
    text: "In local time, even when you cross the date line.",
  },
  {
    icon: BedDouble,
    chip: "bg-livery-1 text-stub-ink",
    title: "Rooms by the night",
    text: "The exact room for your dates, cancellation tier shown up front.",
  },
  {
    icon: Coins,
    chip: "bg-accent text-accent-foreground",
    title: "One budget, your currency",
    text: "Every booking counts against it, converted for you.",
  },
];

// Sample shared trips illustrating the feature (labelled on the page).
/** The newest 3 public trips (most recently updated first), or none. */
async function loadSharedTrips(): Promise<PublicTripPage["data"]> {
  try {
    const { data } = await publicApi.GET("/api/itineraries/public/search", {
      params: { query: { page: 1, limit: 3 } },
    });
    return (data as unknown as PublicTripPage | undefined)?.data ?? [];
  } catch {
    return [];
  }
}

type HotelResult = Schema<"HotelSearchResultDto">;

/**
 * Three hotels to stay at: each course city is searched for one night two
 * weeks out for two guests, and the best-rated hotel of each city is kept,
 * so the three come from different cities. Test data is left out.
 */
async function loadStays(): Promise<{ hotel: HotelResult; city: string }[]> {
  const day = (offset: number) =>
    new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);
  const checkIn = day(14);
  const checkOut = day(15);
  const better = (a: HotelResult, b: HotelResult) =>
    b.ratingAverage - a.ratingAverage ||
    b.ratingCount - a.ratingCount ||
    a.fromPricePerNight - b.fromPricePerNight;
  try {
    const perCity = await Promise.all(
      DESTINATIONS.map(async (d) => {
        const city = d.city.toLowerCase().replace(/ /g, "_");
        const { data } = await publicApi.GET("/api/hotels/search", {
          params: {
            query: { city, checkIn, checkOut, guests: 2, rooms: 1, limit: 10 },
          },
        });
        const best = (data?.data ?? [])
          .filter((h) => !h.name.startsWith("TEST "))
          .sort(better)[0];
        return best ? { hotel: best, city: d.city } : null;
      }),
    );
    return perCity
      .filter((s) => s !== null)
      .sort((a, b) => better(a.hotel, b.hotel))
      .slice(0, 3);
  } catch {
    return [];
  }
}

/** The newest 3 published stories, or none. */
async function loadStories(): Promise<PostSummary[]> {
  try {
    const { data, response } = await publicApi.GET("/api/posts", {
      params: { query: { page: 1, limit: 3 } },
    });
    if (!response.ok) return [];
    return ((data as unknown as PostPage | undefined)?.data ?? []).filter(
      (p) => !p.title.startsWith("TEST "),
    );
  } catch {
    return [];
  }
}

/** The three livery stripes sweeping through a band. */
function LiveryStripes() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {["bg-livery-1", "bg-livery-2", "bg-livery-3"].map((c, i) => (
        <i
          key={c}
          className={`absolute -inset-x-[10%] block h-11 -rotate-[9deg] animate-stripe-in motion-reduce:animate-none ${c}`}
          style={{
            top: `calc(58% + ${i * 50}px)`,
            animationDelay: `${200 + i * 120}ms`,
          }}
        />
      ))}
    </div>
  );
}

export default async function HomePage() {
  const [trips, stays, stories] = await Promise.all([
    loadSharedTrips(),
    loadStays(),
    loadStories(),
  ]);
  const codes = DESTINATIONS.map((d) => d.code);
  return (
    // Full-bleed bands, edge to edge between the header and footer. cqw is
    // the site layout's width without the scrollbar (vw would include it).
    // overflow-x-clip: entrances that start off to the side (FadeIn from
    // "right") must not widen the page before they play.
    <div className="mx-[calc(50%-50cqw)] -mt-10 -mb-10 overflow-x-clip">
      <section
        aria-labelledby="hero-title"
        className="relative overflow-hidden bg-chrome pt-8 pb-14 text-chrome-foreground sm:pt-14 sm:pb-20"
      >
        <LiveryStripes />
        <div className="relative container-page">
          <div className="mb-7 grid items-end gap-6 sm:mb-10 lg:grid-cols-[1fr_auto]">
            <FadeIn>
              <h1
                id="hero-title"
                className="text-display leading-[1.04] font-bold"
              >
                Plan the trip.
                <br />
                Book it.{" "}
                <span className="whitespace-nowrap text-accent">Share it.</span>
              </h1>
            </FadeIn>
            <FadeIn delay={0.2}>
              <p className="max-w-sm text-lg text-chrome-muted max-sm:hidden">
                {SITE.description}
              </p>
              <p className="mt-2 text-sm text-chrome-muted sm:hidden">
                Flights, hotels and day-by-day plans with a budget.
              </p>
            </FadeIn>
          </div>
          <BoardingPassSearch />
        </div>
      </section>

      <section aria-labelledby="tags-title" className="py-24 lg:py-28">
        <div className="container-page">
          <div className="mb-8 grid items-end gap-4 lg:grid-cols-[1fr_0.75fr]">
            <FadeIn inView>
              <h2
                id="tags-title"
                className="text-headline leading-[1.05] font-bold"
              >
                Pick a city, we&apos;ll pack the rest
              </h2>
            </FadeIn>
            <FadeIn inView delay={0.1}>
              <p className="max-w-md text-lg text-muted-foreground">
                Eight cities to start, with the local time there right now and
                whether the sun is up.
              </p>
            </FadeIn>
          </div>
          <DestinationPostcards />
        </div>
      </section>

      <section aria-labelledby="plan-title" className="bg-muted py-24 lg:py-28">
        <div className="container-page grid items-center gap-12 lg:grid-cols-[0.75fr_1.25fr]">
          <div>
            <FadeIn inView>
              <h2
                id="plan-title"
                className="text-headline leading-[1.06] font-bold"
              >
                Book it, and it&apos;s already in the plan
              </h2>
            </FadeIn>
            <Stagger className="mt-8 grid">
              {PLAN_POINTS.map((p) => (
                <StaggerItem
                  key={p.title}
                  className="grid grid-cols-[2.75rem_1fr] items-start gap-4 border-t py-4"
                >
                  <span
                    className={`grid size-11 place-items-center rounded-xl ${p.chip}`}
                  >
                    <p.icon className="size-5" aria-hidden />
                  </span>
                  <span>
                    <span className="block text-lg font-bold">{p.title}</span>
                    <span className="text-muted-foreground">{p.text}</span>
                  </span>
                </StaggerItem>
              ))}
            </Stagger>
            <Button asChild size="lg" className="mt-6 rounded-xl font-bold">
              <Link href="/my/itineraries">
                Start a trip <ArrowRight />
              </Link>
            </Button>
          </div>
          {/* Leans into the right margin: half the page padding until 2xl,
              where the margin is wide enough for 64px. A fixed 64px ran
              past the page edge below about 1350px. */}
          <FadeIn inView from="right" className="lg:-mr-4 2xl:-mr-16">
            {/* GEN-14: its tabs and buttons look clickable, so the whole
                illustration is a way in: it opens your own trips. */}
            <Link
              href="/my/itineraries"
              aria-label="Illustration of the trip planner. Start your own trip"
              className="block rounded-[22px] outline-none focus-visible:ring-4 focus-visible:ring-ring/50"
            >
              <PlannerDemo />
            </Link>
            <p className="mt-3 text-right text-xs font-semibold text-muted-foreground">
              Illustration with sample trips and prices. Click it to start your
              own.
            </p>
          </FadeIn>
        </div>
      </section>

      <section aria-labelledby="trips-title" className="py-24 lg:py-28">
        <div className="container-page">
          <div className="mb-10 grid items-end gap-4 lg:grid-cols-[1fr_0.75fr]">
            <FadeIn inView>
              <h2
                id="trips-title"
                className="text-headline leading-[1.05] font-bold"
              >
                Trips people shared
              </h2>
            </FadeIn>
            <FadeIn inView delay={0.1}>
              <p className="max-w-md text-lg text-muted-foreground">
                Open a shared itinerary, copy it to your account and make it
                yours.
              </p>
            </FadeIn>
          </div>
          {trips.length > 0 && (
            <Stagger className="grid gap-6 md:grid-cols-3">
              {trips.map((trip, i) => (
                <StaggerItem key={trip._id}>
                  <TripCard
                    href={`/itineraries/${trip._id}`}
                    route={tripCode(trip.countries)}
                    days={trip.dayCount}
                    title={trip.title}
                    line={[...new Set(trip.cities)].map(cityName).join(", ")}
                    author={trip.author.name}
                    initials={initials(trip.author.name)}
                    figure={tripDate(trip.startDate)}
                    tone={i}
                  />
                </StaggerItem>
              ))}
            </Stagger>
          )}
          <Button
            asChild
            variant={trips.length ? "ghost" : "outline"}
            size="lg"
            className="mt-6 rounded-xl font-bold"
          >
            <Link href="/itineraries">
              See all shared trips <ArrowRight />
            </Link>
          </Button>
        </div>
      </section>

      <section
        aria-labelledby="stays-title"
        className="bg-muted py-24 lg:py-28"
      >
        <div className="container-page">
          <div className="mb-10 grid items-end gap-4 lg:grid-cols-[1fr_0.75fr]">
            <FadeIn inView>
              <h2
                id="stays-title"
                className="text-headline leading-[1.05] font-bold"
              >
                Places to stay
              </h2>
            </FadeIn>
            <FadeIn inView delay={0.1}>
              <p className="max-w-md text-lg text-muted-foreground">
                The best-rated hotel in each city, with the cheapest room for
                two on a night in two weeks.
              </p>
            </FadeIn>
          </div>
          {stays.length > 0 && (
            <Stagger className="grid gap-6 md:grid-cols-3">
              {stays.map(({ hotel, city }) => (
                <StaggerItem key={hotel.id}>
                  <StayCard hotel={hotel} city={city} />
                </StaggerItem>
              ))}
            </Stagger>
          )}
          <Button
            asChild
            variant={stays.length ? "ghost" : "outline"}
            size="lg"
            className="mt-6 rounded-xl font-bold"
          >
            <Link href="/hotels">
              Search all hotels <ArrowRight />
            </Link>
          </Button>
        </div>
      </section>

      <section aria-labelledby="stories-title" className="py-24 lg:py-28">
        <div className="container-page">
          <div className="mb-10 grid items-end gap-4 lg:grid-cols-[1fr_0.75fr]">
            <FadeIn inView>
              <h2
                id="stories-title"
                className="text-headline leading-[1.05] font-bold"
              >
                Stories from the road
              </h2>
            </FadeIn>
            <FadeIn inView delay={0.1}>
              <p className="max-w-md text-lg text-muted-foreground">
                What travellers saw, ate and would do again, newest first.
              </p>
            </FadeIn>
          </div>
          {stories.length > 0 && (
            <Stagger className="grid gap-6 md:grid-cols-3">
              {stories.map((post) => (
                <StaggerItem key={post._id}>
                  <PostCard post={post} />
                </StaggerItem>
              ))}
            </Stagger>
          )}
          <Button
            asChild
            variant={stories.length ? "ghost" : "outline"}
            size="lg"
            className="mt-6 rounded-xl font-bold"
          >
            <Link href="/blog">
              Read all stories <ArrowRight />
            </Link>
          </Button>
        </div>
      </section>

      <section
        aria-labelledby="close-title"
        className="relative overflow-hidden chrome-scope pt-24 pb-28 text-center"
      >
        <div
          aria-hidden
          className="mb-10 flex w-max animate-marquee gap-10 font-heading text-[clamp(2.75rem,8vw,5.5rem)] leading-none font-bold tracking-[-0.03em] whitespace-nowrap motion-reduce:animate-none"
        >
          {[...codes, ...codes].map((c, i) => (
            <span
              key={i}
              className={
                i % 4 === 0
                  ? "text-accent"
                  : i % 4 === 2
                    ? "text-livery-1"
                    : "text-chrome-foreground/15"
              }
            >
              {c}
            </span>
          ))}
        </div>
        <div className="container-page">
          <FadeIn inView>
            <h2
              id="close-title"
              className="text-closing leading-none font-bold"
            >
              Where to next?
            </h2>
            <p className="mx-auto mt-4 max-w-md text-lg text-muted-foreground">
              Start with a flight, a room or an empty plan. Add the rest
              whenever you like.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Button asChild size="lg" className="rounded-xl font-bold">
                <Link href="/flights">
                  Search flights <ArrowRight />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="rounded-xl font-bold"
              >
                <Link href="/hotels">
                  <BedDouble /> Find a room
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="rounded-xl font-bold"
              >
                <Link href="/my/itineraries">Plan a trip</Link>
              </Button>
            </div>
          </FadeIn>
        </div>
      </section>
    </div>
  );
}
