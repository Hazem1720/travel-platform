import Link from "next/link";

import { SITE } from "@/lib/site";

export function SiteFooter() {
  return (
    <footer className="border-t bg-muted/40">
      <div className="container-page flex flex-col gap-4 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <p>{SITE.name}. GIU Software Project I, Winter 2026.</p>
        <nav aria-label="Footer" className="flex gap-4">
          <Link href="/flights" className="hover:text-foreground">
            Flights
          </Link>
          <Link href="/hotels" className="hover:text-foreground">
            Hotels
          </Link>
          <Link href="/blog" className="hover:text-foreground">
            Blog
          </Link>
        </nav>
      </div>
    </footer>
  );
}
