import { Star } from "lucide-react";

import { FlipCode } from "@/components/motion";
import { destinationByCity, localClock } from "@/lib/destinations";
import { cn } from "@/lib/utils";

/**
 * The hotel's star class (1-5). Teal, not mustard: mustard is the action
 * colour, and mustard on paper is too faint to read as information.
 */
export function StarClass({
  stars,
  className,
}: {
  stars: number;
  className?: string;
}) {
  return (
    <span
      className={cn("inline-flex items-center gap-0.5 text-primary", className)}
      role="img"
      aria-label={`${stars}-star hotel`}
    >
      {Array.from({ length: stars }, (_, i) => (
        <Star key={i} className="size-3.5 fill-current" aria-hidden />
      ))}
    </span>
  );
}

/**
 * The guests' average rating (HTL-23). A hotel nobody has rated yet says so
 * instead of showing 0.
 */
export function GuestRating({
  average,
  count,
  className,
}: {
  average: number;
  count: number;
  className?: string;
}) {
  if (!count) {
    return (
      <span className={cn("text-sm text-muted-foreground", className)}>
        No guest ratings yet
      </span>
    );
  }
  return (
    <span className={cn("inline-flex items-center gap-2 text-sm", className)}>
      <span className="rounded-md bg-chrome px-1.5 py-0.5 font-mono text-xs font-bold text-chrome-foreground tabular-nums">
        {average.toFixed(1)}
      </span>
      <span className="text-muted-foreground">
        from {count} guest{count === 1 ? "" : "s"}
      </span>
    </span>
  );
}

/**
 * The hotel's first photo. Without one, the hotel is shown the way the world
 * shows every place (DESIGN.md): a teal stamp with the city's airport code,
 * its name and the local time, over a livery band. Photos are uploads served
 * by the backend (/api/uploads/...), so a plain <img> is used.
 */
export function HotelPhoto({
  cityId,
  src,
  size = "sm",
  className,
}: {
  cityId: string;
  src?: string;
  size?: "sm" | "lg";
  className?: string;
}) {
  if (src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt=""
        loading="lazy"
        className={cn("size-full object-cover", className)}
      />
    );
  }
  const place = destinationByCity(cityId);
  return (
    <span
      aria-hidden
      className={cn(
        "relative grid size-full content-center justify-items-center gap-1 overflow-hidden bg-chrome px-4 pb-3 text-center text-chrome-foreground",
        className,
      )}
    >
      <span
        className={cn(
          "font-heading leading-none font-bold",
          size === "lg" ? "text-[clamp(2.4rem,5vw,3.6rem)]" : "text-[2.1rem]",
        )}
      >
        <FlipCode code={place?.code ?? cityId.slice(0, 3).toUpperCase()} />
      </span>
      <span className="font-semibold text-chrome-muted">
        {place?.city ?? cityId}
      </span>
      {place && (
        <span className="mt-1 font-mono text-xs font-semibold tracking-[0.12em] text-chrome-muted uppercase tabular-nums">
          Local {localClock(place.timeZone)}
        </span>
      )}
      <span className="absolute inset-x-0 bottom-0 h-2 livery-band" />
    </span>
  );
}
