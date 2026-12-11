import type { LucideIcon } from "lucide-react";
import { SearchX } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * A friendly "nothing here" message for empty lists and searches (GEN-04):
 * an empty ticket of paper with a dashed edge. `livery` adds the stripe cap
 * for whole-page messages (not found, errors).
 */
export function EmptyState({
  icon: Icon = SearchX,
  title,
  description,
  action,
  livery = false,
  className,
}: {
  icon?: LucideIcon;
  title: string;
  description?: React.ReactNode;
  action?: React.ReactNode;
  livery?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative flex flex-col items-center gap-3 overflow-hidden rounded-[20px] border-2 border-dashed bg-card px-6 py-14 text-center text-card-foreground",
        className,
      )}
    >
      {livery && (
        <span
          aria-hidden
          className="absolute inset-x-0 top-0 h-2 livery-band"
        />
      )}
      <span className="grid size-12 place-items-center rounded-full bg-secondary text-secondary-foreground">
        <Icon className="size-5" aria-hidden />
      </span>
      {/* A card title, not a display line: Switzer, not the display face (DESIGN.md, The Display Face Rule). */}
      <h2 className="font-sans text-xl leading-snug font-bold tracking-normal text-balance">
        {title}
      </h2>
      {description && (
        <p className="max-w-md text-pretty text-muted-foreground">
          {description}
        </p>
      )}
      {action && <div className="pt-2">{action}</div>}
    </div>
  );
}
