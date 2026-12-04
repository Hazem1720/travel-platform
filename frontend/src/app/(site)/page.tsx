import Link from "next/link";
import { BedDouble, Map, NotebookPen, Plane } from "lucide-react";

import { FadeIn, Stagger, StaggerItem } from "@/components/motion";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { SITE } from "@/lib/site";

// Rendering: static. Nothing here depends on the visitor, so it is
// prerendered at build time and served from the CDN.

const FEATURES = [
  {
    icon: Plane,
    title: "Flights",
    text: "One-way and round trips, every cabin, times in each airport's local time.",
    href: "/flights",
  },
  {
    icon: BedDouble,
    title: "Hotels",
    text: "Pick the exact rooms you want for your dates, with clear cancellation tiers.",
    href: "/hotels",
  },
  {
    icon: Map,
    title: "Itineraries",
    text: "Plan day by day, track a budget in your own currency and share it.",
    href: "/itineraries",
  },
  {
    icon: NotebookPen,
    title: "Blog",
    text: "Read and write travel stories from the community.",
    href: "/blog",
  },
];

export default function HomePage() {
  return (
    <div className="space-y-20">
      <section className="relative overflow-hidden rounded-3xl bg-primary px-6 py-20 text-primary-foreground sm:px-12">
        <div
          aria-hidden
          className="absolute -top-24 -right-24 size-96 rounded-full bg-accent/40 blur-3xl"
        />
        <div
          aria-hidden
          className="absolute -bottom-32 -left-16 size-80 rounded-full bg-primary-foreground/10 blur-3xl"
        />
        <div className="relative max-w-2xl space-y-6">
          <FadeIn>
            <h1 className="text-4xl font-bold sm:text-5xl lg:text-6xl">
              Plan the trip. Book it. Share it.
            </h1>
          </FadeIn>
          <FadeIn delay={0.1}>
            <p className="text-lg text-primary-foreground/80">
              {SITE.description}
            </p>
          </FadeIn>
          <FadeIn delay={0.2} className="flex flex-wrap gap-3">
            <Button size="lg" variant="accent" asChild>
              <Link href="/flights">Search flights</Link>
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="border-primary-foreground/30 bg-transparent text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"
              asChild
            >
              <Link href="/hotels">Find a hotel</Link>
            </Button>
          </FadeIn>
        </div>
      </section>

      <section className="space-y-8">
        <FadeIn inView>
          <h2 className="text-2xl font-semibold sm:text-3xl">
            Everything for your trip
          </h2>
        </FadeIn>
        <Stagger className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map(({ icon: Icon, title, text, href }) => (
            <StaggerItem key={title}>
              <Link href={href} className="group block h-full">
                <Card className="h-full transition-all group-hover:-translate-y-1 group-hover:shadow-md">
                  <CardHeader className="gap-3">
                    <span className="grid size-10 place-items-center rounded-lg bg-secondary text-secondary-foreground">
                      <Icon className="size-5" aria-hidden />
                    </span>
                    <CardTitle>{title}</CardTitle>
                    <CardDescription>{text}</CardDescription>
                  </CardHeader>
                </Card>
              </Link>
            </StaggerItem>
          ))}
        </Stagger>
      </section>
    </div>
  );
}
