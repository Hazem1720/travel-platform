"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { errorMessage } from "@/lib/api/client";

/**
 * One change to my itinerary: run it, say so when asked, and refresh the
 * server-rendered page so days, numbers, dates and totals come back
 * recalculated by the backend. Errors become a toast and return false.
 */
export function useMutate() {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function run(fn: () => Promise<unknown>, done?: string) {
    setPending(true);
    try {
      await fn();
      if (done) toast.success(done);
      router.refresh();
      return true;
    } catch (err) {
      toast.error(errorMessage(err));
      return false;
    } finally {
      setPending(false);
    }
  }

  return { run, pending };
}
