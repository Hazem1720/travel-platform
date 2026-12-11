import * as React from "react";
import { Slot } from "radix-ui";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl text-sm font-bold whitespace-nowrap transition-all outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground shadow-xs hover:bg-primary/90",
        accent: "bg-accent text-accent-foreground shadow-xs hover:bg-accent/90",
        destructive:
          "bg-destructive text-destructive-foreground shadow-xs hover:bg-destructive/90 focus-visible:ring-destructive/20",
        outline:
          "border bg-background shadow-xs hover:bg-secondary hover:text-secondary-foreground dark:border-input dark:bg-input/30",
        secondary:
          "bg-secondary text-secondary-foreground shadow-xs hover:bg-secondary/80",
        // GEN-17: a quiet button still reads as a button. Text buttons
        // ("See all", "Back to", "Cancel", row actions) carry a thin border
        // and no fill; only the header's icon controls use `plain`. A red
        // (text-destructive) one takes a red border to match.
        ghost:
          "border border-primary/70 bg-transparent hover:border-primary hover:bg-secondary hover:text-secondary-foreground [&.text-destructive]:border-destructive/70 [&.text-destructive]:hover:border-destructive",
        plain: "hover:bg-secondary hover:text-secondary-foreground",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        // F24: 44px tall on phones (the usual smallest comfortable tap
        // target), the compact sizes from the sm breakpoint up.
        default: "h-11 px-4 py-2 has-[>svg]:px-3.5 sm:h-10",
        sm: "h-11 gap-1.5 rounded-lg px-3 has-[>svg]:px-2.5 sm:h-8",
        lg: "h-12 rounded-xl px-6 text-base has-[>svg]:px-5",
        icon: "size-11 sm:size-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  }) {
  const Comp = asChild ? Slot.Root : "button";

  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
