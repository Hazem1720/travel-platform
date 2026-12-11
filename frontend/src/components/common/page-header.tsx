import { cn } from "@/lib/utils";

/**
 * The title block at the top of every page (GEN-14, GEN-17): a Panchang
 * headline with a short muted lead (DESIGN.md, Typography: Headline, Lead).
 * It does not animate: it is seen on every page, and a fade would hide the
 * title until JavaScript loads.
 */
export function PageHeader({
  title,
  description,
  actions,
  className,
}: {
  title: string;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-5 pb-8 sm:flex-row sm:items-end sm:justify-between",
        className,
      )}
    >
      <div className="space-y-3">
        <h1 className="text-[clamp(1.8rem,3.4vw,2.9rem)] leading-[1.05] font-extrabold text-balance">
          {title}
        </h1>
        {description && (
          <p className="max-w-md text-lg text-pretty text-muted-foreground">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
