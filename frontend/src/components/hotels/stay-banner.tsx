import { BedDouble, Pencil } from "lucide-react";

/**
 * The heading over hotel results, the hotel version of the flights route
 * band: the place in big type on the teal livery, with the stay summary.
 * The band is the summary of a native <details>, so "Change search" opens
 * the full form (`children`) with or without JavaScript.
 */
export function StayBanner({
  place,
  region,
  summary,
  children,
}: {
  place: string;
  region: string;
  summary: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <details className="group">
      <summary className="block cursor-pointer list-none overflow-hidden rounded-[22px] bg-chrome text-chrome-foreground outline-none focus-visible:ring-4 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
        <div className="flex flex-wrap items-end gap-x-6 gap-y-3 px-6 pt-6 pb-7 sm:px-8">
          <h2 className="flex items-center gap-4 text-[clamp(2.2rem,5vw,3.6rem)] leading-none font-extrabold">
            <BedDouble
              className="size-[0.7em] shrink-0 text-accent"
              aria-hidden
            />
            <span>
              {place}
              <span className="mt-1.5 block font-sans text-sm font-semibold tracking-normal text-chrome-muted">
                {region}
              </span>
            </span>
          </h2>
          <div className="grid gap-3 pb-1 sm:ml-auto sm:justify-items-end">
            <p className="text-sm font-semibold text-chrome-muted">{summary}</p>
            <span className="inline-flex w-fit items-center gap-2 rounded-xl border border-chrome-foreground/45 px-4 py-2 text-sm font-bold text-chrome-foreground transition-colors group-hover:bg-chrome-foreground/10">
              <Pencil className="size-4" aria-hidden />
              <span className="group-open:hidden">Change search</span>
              <span className="hidden group-open:inline">Hide search</span>
            </span>
          </div>
        </div>
        <div aria-hidden className="h-2.5 livery-band" />
      </summary>
      <div className="mt-5">{children}</div>
    </details>
  );
}
