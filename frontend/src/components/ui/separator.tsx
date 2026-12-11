"use client";

import * as React from "react";
import { Separator as SeparatorPrimitive } from "radix-ui";

import { cn } from "@/lib/utils";

/**
 * A hairline rule. `variant="dashed"` is the 1px dashed rule between field
 * cells and list rows; a perforation is thicker, e.g. `className="border-t-[2.5px]"`
 * (DESIGN.md, Shapes).
 */
function Separator({
  className,
  orientation = "horizontal",
  decorative = true,
  variant = "solid",
  ...props
}: React.ComponentProps<typeof SeparatorPrimitive.Root> & {
  variant?: "solid" | "dashed";
}) {
  const horizontal = orientation === "horizontal";
  return (
    <SeparatorPrimitive.Root
      data-slot="separator"
      data-variant={variant}
      decorative={decorative}
      orientation={orientation}
      className={cn(
        "shrink-0",
        variant === "solid" &&
          (horizontal ? "h-px w-full bg-border" : "h-full w-px bg-border"),
        variant === "dashed" &&
          (horizontal
            ? "h-0 w-full border-t border-dashed"
            : "h-full w-0 border-l border-dashed"),
        className,
      )}
      {...props}
    />
  );
}

export { Separator };
