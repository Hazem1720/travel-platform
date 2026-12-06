import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";

/**
 * Previous / next links for a paginated list (GEN-05: 10 rows per page).
 * `href(page)` builds the link, so the page lives in the URL and the list
 * is rendered on the server.
 */
export function Pagination({
  page,
  totalPages,
  href,
  label = "Pages",
}: {
  page: number;
  totalPages: number;
  href: (page: number) => string;
  label?: string;
}) {
  if (totalPages <= 1) return null;
  const hasPrev = page > 1;
  const hasNext = page < totalPages;

  return (
    <nav
      aria-label={label}
      className="flex items-center justify-between gap-4 pt-4"
    >
      <Button variant="outline" size="sm" asChild={hasPrev} disabled={!hasPrev}>
        {hasPrev ? (
          <Link href={href(page - 1)} scroll={false}>
            <ChevronLeft /> Previous
          </Link>
        ) : (
          <span>
            <ChevronLeft /> Previous
          </span>
        )}
      </Button>
      <span className="text-sm text-muted-foreground">
        Page {page} of {totalPages}
      </span>
      <Button variant="outline" size="sm" asChild={hasNext} disabled={!hasNext}>
        {hasNext ? (
          <Link href={href(page + 1)} scroll={false}>
            Next <ChevronRight />
          </Link>
        ) : (
          <span>
            Next <ChevronRight />
          </span>
        )}
      </Button>
    </nav>
  );
}
