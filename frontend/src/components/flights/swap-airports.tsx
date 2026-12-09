"use client";

import { useState } from "react";
import { ArrowLeftRight } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * Swaps the From and To codes of the enclosing search form. The form itself
 * stays a plain server-rendered GET form; this is only a convenience.
 */
export function SwapAirports() {
  const [turned, setTurned] = useState(false);
  return (
    <button
      type="button"
      aria-label="Swap origin and destination"
      onClick={(e) => {
        const form = e.currentTarget.form;
        const from = form?.elements.namedItem(
          "from",
        ) as HTMLInputElement | null;
        const to = form?.elements.namedItem("to") as HTMLInputElement | null;
        if (!from || !to) return;
        [from.value, to.value] = [to.value, from.value];
        setTurned((t) => !t);
      }}
      className={cn(
        "grid size-9 cursor-pointer place-items-center rounded-full border bg-card text-primary transition-[rotate,border-color] duration-500 hover:border-primary",
        turned && "rotate-180",
      )}
    >
      <ArrowLeftRight className="size-4" />
    </button>
  );
}
