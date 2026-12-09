import Link from "next/link";

import { SITE } from "@/lib/site";

import { LogoMark } from "./logo";

const LINKS = [
  { href: "/flights", label: "Flights" },
  { href: "/hotels", label: "Hotels" },
  { href: "/itineraries", label: "Itineraries" },
  { href: "/blog", label: "Blog" },
  { href: "/terms", label: "Terms" },
];

export function SiteFooter() {
  return (
    <footer className="chrome-scope">
      <div aria-hidden className="h-2 livery-band" />
      <div className="container-page flex flex-col gap-4 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-center gap-2">
          <LogoMark className="size-5 text-foreground" />
          <span>
            <span className="font-heading font-bold text-foreground">
              {SITE.name}
            </span>
            . GIU Software Project I, Winter 2026.
          </span>
        </p>
        <nav
          aria-label="Footer"
          className="flex flex-wrap gap-x-5 gap-y-2 font-semibold"
        >
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="hover:text-foreground">
              {l.label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
