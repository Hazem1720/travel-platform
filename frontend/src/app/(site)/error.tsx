"use client";

import { useEffect } from "react";
import { AlertTriangle } from "lucide-react";

import { EmptyState } from "@/components/common/empty-state";
import { Button } from "@/components/ui/button";

// Shown when a page throws (GEN-16): explain and offer a way to recover.
export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <EmptyState
      livery
      icon={AlertTriangle}
      title="Something went wrong"
      description="We could not load this page. Please try again in a moment."
      action={<Button onClick={reset}>Try again</Button>}
    />
  );
}
