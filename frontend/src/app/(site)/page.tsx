import Link from "next/link";
import { ArrowRight, BedDouble, Coins, PlaneLanding } from "lucide-react";

import { BoardingPassSearch } from "@/components/home/boarding-pass-search";
import { LuggageTags } from "@/components/home/luggage-tags";
import { PlannerDemo } from "@/components/home/planner-demo";
import { FadeIn, Stagger, StaggerItem } from "@/components/motion";
import { Button } from "@/components/ui/button";
import { DESTINATIONS } from "@/lib/destinations";
import { SITE } from "@/lib/site";

// Rendering: static. Nothing here depends on the visitor, so it is
// prerendered at build time and served from the CDN. Clocks, dates and
// animations run in the browser.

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
const TRIPS = [
  {
    route: "CAI · HND",
    days: 4,
    band: "bg-primary text-primary-foreground",
    title: "Four days in Tokyo on a student budget",
    meta: "Temples, ramen counters and one very early fish market.",
    name: "Mariam A.",
    initials: "MA",
    avatar: "bg-livery-1 text-stub-ink",
    total: "EGP 62,400",
  },
  {
    route: "CDG · FRA",
    days: 5,
    band: "bg-accent text-accent-foreground",
    title: "Paris and Frankfurt by train in a long weekend",
    meta: "Two cities, one rail pass, the Louvre at opening time.",
    name: "Youssef K.",
    initials: "YK",
    avatar: "bg-secondary text-secondary-foreground",
    total: "EGP 48,900",
  },
  {
    route: "CAI · DXB",
    days: 6,
    band: "bg-livery-1 text-stub-ink",
    title: "Dubai with my parents: slow days, early dinners",
    meta: "Short walks, good views, everything booked ahead.",
    name: "Nour H.",
    initials: "NH",
    avatar: "bg-accent text-accent-foreground",
    total: "EGP 71,250",
  },
];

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

export default function HomePage() {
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
                className="text-[clamp(2rem,4.4vw,3.7rem)] leading-[1.04] font-extrabold"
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
                className="text-[clamp(1.8rem,3.4vw,2.9rem)] leading-[1.05] font-extrabold"
              >
                Pick a tag, we&apos;ll pack the rest
              </h2>
            </FadeIn>
            <FadeIn inView delay={0.1}>
              <p className="max-w-md text-lg text-muted-foreground">
                Eight cities to start. The clock on each tag is the local time
                there right now.
              </p>
            </FadeIn>
          </div>
          <LuggageTags />
        </div>
      </section>

      <section aria-labelledby="plan-title" className="bg-muted py-24 lg:py-28">
        <div className="container-page grid items-center gap-12 lg:grid-cols-[0.75fr_1.25fr]">
          <div>
            <FadeIn inView>
              <h2
                id="plan-title"
                className="text-[clamp(1.8rem,3.2vw,2.7rem)] leading-[1.06] font-extrabold"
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
              <Link href="/itineraries">
                Start an itinerary <ArrowRight />
              </Link>
            </Button>
          </div>
          {/* Leans into the right margin: half the page padding until 2xl,
              where the margin is wide enough for 64px. A fixed 64px ran
              past the page edge below about 1350px. */}
          <FadeIn inView from="right" className="lg:-mr-4 2xl:-mr-16">
            <PlannerDemo />
            <p className="mt-3 text-right text-xs font-semibold text-muted-foreground">
              Illustration with sample trips and prices.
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
                className="text-[clamp(1.8rem,3.4vw,2.9rem)] leading-[1.05] font-extrabold"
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
          <Stagger className="grid gap-6 md:grid-cols-3">
            {TRIPS.map((t) => (
              <StaggerItem key={t.title}>
                <Link
                  href="/itineraries"
                  className="group grid h-full grid-rows-[auto_1fr_auto] overflow-hidden rounded-[20px] border bg-card text-card-foreground transition-[translate,rotate,box-shadow] duration-500 outline-none hover:-translate-y-1.5 hover:-rotate-1 hover:shadow-[0_30px_50px_-28px_color-mix(in_oklch,var(--shadow-ink),transparent_45%)] focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span
                    className={`flex items-center justify-between px-5 py-4 ${t.band}`}
                  >
                    <b className="font-heading text-xl font-extrabold">
                      {t.route}
                    </b>
                    <span className="font-mono text-xs font-semibold tracking-[0.08em] uppercase">
                      {t.days} days
                    </span>
                  </span>
                  <span className="grid content-start gap-2 p-5">
                    <span className="text-xl leading-snug font-bold">
                      {t.title}
                    </span>
                    <span className="text-muted-foreground">{t.meta}</span>
                  </span>
                  <span className="flex items-center gap-2.5 border-t border-dashed px-5 py-3.5 text-sm font-semibold">
                    <span
                      aria-hidden
                      className={`grid size-8 place-items-center rounded-full text-xs font-bold ${t.avatar}`}
                    >
                      {t.initials}
                    </span>
                    {t.name}
                    <span className="ml-auto font-mono text-[13px] font-medium text-muted-foreground tabular-nums">
                      {t.total}
                    </span>
                  </span>
                </Link>
              </StaggerItem>
            ))}
          </Stagger>
          <p className="mt-4 font-mono text-xs text-muted-foreground">
            Sample trips for this preview.
          </p>
        </div>
      </section>

      <section
        aria-labelledby="close-title"
        className="relative overflow-hidden chrome-scope pt-24 pb-28 text-center"
      >
        <div
          aria-hidden
          className="mb-10 flex w-max animate-marquee gap-10 font-heading text-[clamp(3.5rem,11vw,8rem)] leading-none font-extrabold tracking-[-0.03em] whitespace-nowrap motion-reduce:animate-none"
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
              className="text-[clamp(2.2rem,5vw,4rem)] leading-none font-extrabold"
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
                <Link href="/itineraries">Plan an itinerary</Link>
              </Button>
            </div>
          </FadeIn>
        </div>
      </section>
    </div>
  );
}
