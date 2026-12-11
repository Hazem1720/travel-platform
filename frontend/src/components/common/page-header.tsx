import { cn } from "@/lib/utils";

/**
 * The title block at the top of every page (GEN-14, GEN-17): a Fraunces
 * headline with a short muted lead (DESIGN.md, Typography: Headline, Lead).
 * `band` sets it on a teal livery band instead of the paper (DESIGN.md,
 * Title Band): the browse pages a visitor lands on (flights, hotels, trips,
 * stories), which otherwise open as a plain title on paper. The band is
 * `chrome-scope`, so a lead and buttons in it remap to read on teal.
 * It does not animate: it is seen on every page, and a fade would hide the
 * title until JavaScript loads.
 */
export function PageHeader({
  title,
  description,
  actions,
  band = false,
  className,
}: {
  title: string;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  band?: boolean;
  className?: string;
}) {
  const content = (
    <>
      <div className="space-y-3">
        <h1 className="text-headline leading-[1.05] font-bold text-balance">
          {title}
        </h1>
        {description && (
          <p className="max-w-md text-lg text-pretty text-muted-foreground">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </>
  );
  const row = "flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between";
  if (band) {
    return (
      <div
        className={cn(
          "mb-8 overflow-hidden rounded-[22px] chrome-scope",
          className,
        )}
      >
        <div className={cn(row, "px-6 pt-7 pb-8 sm:px-8 sm:pt-9")}>
          {content}
        </div>
        <div aria-hidden className="h-2.5 livery-band" />
      </div>
    );
  }
  return <div className={cn(row, "pb-8", className)}>{content}</div>;
}
