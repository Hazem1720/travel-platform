import { Skeleton } from "@/components/ui/skeleton";

// Shown while a page's server data loads (GEN-16). Add a loading.tsx next to
// a page for a skeleton shaped like that page.
export default function Loading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading">
      {/* Shaped like PageHeader, then a grid of 20px cards. */}
      <Skeleton className="h-12 w-72 max-w-full rounded-xl" />
      <Skeleton className="h-5 w-96 max-w-full" />
      <div className="grid gap-4 pt-2 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-44 rounded-[20px]" />
        ))}
      </div>
    </div>
  );
}
