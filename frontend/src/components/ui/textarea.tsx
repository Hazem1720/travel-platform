import * as React from "react";

import { cn } from "@/lib/utils";

// The same field tile as Input (DESIGN.md, Field tile): a muted fill that turns
// to paper with a teal ring on focus. Typed text stays regular weight because
// a textarea holds sentences (reviews, comments, report reasons).
function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "flex field-sizing-content min-h-24 w-full resize-y rounded-xl border border-transparent bg-muted px-4 py-3 text-base caret-primary shadow-none transition-[color,box-shadow] outline-none placeholder:font-normal placeholder:text-muted-foreground/70 disabled:cursor-not-allowed disabled:opacity-50 md:text-[15px] dark:bg-muted",
        "focus-visible:border-ring focus-visible:bg-card focus-visible:ring-[3px] focus-visible:ring-ring/30",
        "aria-invalid:border-destructive aria-invalid:ring-destructive/20",
        className,
      )}
      {...props}
    />
  );
}

export { Textarea };
