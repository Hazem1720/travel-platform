import Link from "next/link";

import { SITE } from "@/lib/site";

/** The tail fin: three livery stripes on a swept fin. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={className}>
      {/* A swept tail fin split into the three livery stripes. */}
      <path d="M14 4 H21 L19.83 11 H11.67 Z" fill="var(--livery-1)" />
      <path d="M11.67 11 H19.83 L18.33 20 H8.67 Z" fill="var(--livery-2)" />
      <path d="M8.67 20 H18.33 L17 28 H6 Z" fill="var(--livery-3)" />
      <path
        d="M2 28 H28"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Logo() {
  return (
    <Link
      href="/"
      className="flex items-center gap-2 font-heading text-lg font-bold tracking-[-0.02em]"
    >
      <LogoMark className="size-7" />
      {SITE.name}
    </Link>
  );
}
