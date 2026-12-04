import Link from "next/link";
import { Plane } from "lucide-react";

import { SITE } from "@/lib/site";

export function Logo() {
  return (
    <Link
      href="/"
      className="flex items-center gap-2 font-heading text-lg font-semibold tracking-tight"
    >
      <span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground">
        <Plane className="size-4 -rotate-45" aria-hidden />
      </span>
      {SITE.name}
    </Link>
  );
}
