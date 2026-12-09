import { Plane } from "lucide-react";

import { cn } from "@/lib/utils";

const label =
  "font-mono text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase";

export type PassCell = {
  label: string;
  value: React.ReactNode;
  sub?: React.ReactNode;
};

/**
 * One flight printed as a boarding pass: a header line, the two airport
 * codes with the flight path between them, ruled cells for the details, and
 * a stub on the right (below on phones) for the price or the reference.
 * Server-safe; the stub's tone is "accent" for an action, "chrome" for a
 * record.
 */
export function FlightPass({
  head,
  headRight,
  from,
  to,
  cells,
  stub,
  stubTone = "accent",
  className,
}: {
  head: React.ReactNode;
  headRight?: React.ReactNode;
  from: { code: string; name: string };
  to: { code: string; name: string };
  cells: PassCell[];
  stub?: React.ReactNode;
  stubTone?: "accent" | "chrome";
  className?: string;
}) {
  return (
    <div
      className={cn(
        "grid drop-shadow-[0_24px_30px_color-mix(in_oklch,var(--shadow-ink),transparent_84%)]",
        stub && "lg:grid-cols-[minmax(0,1fr)_260px]",
        className,
      )}
    >
      <div
        className={cn(
          "relative overflow-hidden rounded-[22px] bg-card px-5 pt-7 pb-5 text-card-foreground sm:px-7",
          stub &&
            "rounded-b-none lg:rounded-l-[22px] lg:rounded-r-none lg:ticket-notch lg:[--notch-x:100%]",
        )}
      >
        <div aria-hidden className="absolute inset-x-0 top-0 h-2 livery-band" />
        <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3">
          <div className="flex min-w-0 items-center gap-3">{head}</div>
          {headRight}
        </div>

        <div className="grid grid-cols-[minmax(0,1fr)_minmax(48px,0.8fr)_minmax(0,1fr)] items-center gap-3 py-5">
          <div className="min-w-0">
            <p className={label}>From</p>
            <p className="font-heading text-[clamp(1.6rem,6vw,4.2rem)] leading-none font-extrabold tracking-[-0.02em]">
              {from.code}
            </p>
            <p className="mt-1 truncate font-semibold text-muted-foreground">
              {from.name}
            </p>
          </div>
          <div aria-hidden className="relative h-14">
            <svg
              viewBox="0 0 100 56"
              preserveAspectRatio="none"
              className="size-full overflow-visible"
            >
              <path
                d="M0 50 Q50 -6 100 50"
                fill="none"
                stroke="var(--primary)"
                strokeWidth="2"
                strokeDasharray="2 7"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
            <Plane className="absolute top-0 left-1/2 size-5 -translate-x-1/2 rotate-45 fill-current text-primary" />
          </div>
          <div className="min-w-0 text-right">
            <p className={label}>To</p>
            <p className="font-heading text-[clamp(1.6rem,6vw,4.2rem)] leading-none font-extrabold tracking-[-0.02em]">
              {to.code}
            </p>
            <p className="mt-1 truncate font-semibold text-muted-foreground">
              {to.name}
            </p>
          </div>
        </div>

        <dl
          className={cn(
            "grid grid-cols-2 border-t border-dashed",
            cells.length >= 4 ? "md:grid-cols-4" : "md:grid-cols-3",
          )}
        >
          {cells.map((c, i) => (
            <div
              key={c.label}
              className={cn(
                "grid content-start gap-1 px-3 pt-4 pb-1",
                i % 2 === 1 && "border-l",
                i >= 2 && "max-md:border-t md:border-l",
                (i === 0 || (i === 2 && cells.length >= 4)) && "max-md:pl-0",
                i === 0 && "pl-0",
              )}
            >
              <dt className={label}>{c.label}</dt>
              <dd className="text-lg font-bold">{c.value}</dd>
              {c.sub && (
                <dd className="text-xs font-medium text-muted-foreground">
                  {c.sub}
                </dd>
              )}
            </div>
          ))}
        </dl>
      </div>

      {stub && (
        <div
          className={cn(
            "relative grid content-between gap-5 rounded-b-[22px] p-6 before:absolute before:inset-x-6 before:top-0 before:border-t-[2.5px] before:border-dashed before:border-current/30 lg:rounded-l-none lg:rounded-r-[22px] lg:ticket-notch lg:[--notch-x:0] lg:before:inset-x-auto lg:before:inset-y-6 lg:before:left-0 lg:before:border-t-0 lg:before:border-l-[2.5px]",
            stubTone === "accent"
              ? "bg-accent text-accent-foreground"
              : "bg-chrome text-chrome-foreground",
          )}
        >
          {stub}
        </div>
      )}
    </div>
  );
}

/** A decorative barcode drawn from a seed (route or booking reference). */
export function Barcode({
  bars,
  className,
}: {
  bars: number[];
  className?: string;
}) {
  return (
    <div
      aria-hidden
      className={cn("flex h-12 items-stretch gap-0.5", className)}
    >
      {bars.map((w, i) => (
        <i
          key={i}
          className="block rounded-[1px] bg-current"
          style={{ width: w }}
        />
      ))}
    </div>
  );
}
