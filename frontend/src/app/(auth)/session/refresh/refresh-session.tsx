"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { Loader2 } from "lucide-react";

import { useSession } from "@/components/providers/session-provider";
import { refreshSession } from "@/lib/api/client";
import { safeNext } from "@/lib/auth/roles";

export function RefreshSession() {
  const router = useRouter();
  const params = useSearchParams();
  const { reload } = useSession();
  const next = safeNext(params.get("next")) ?? "/";

  useEffect(() => {
    let cancelled = false;
    void refreshSession().then(async (ok) => {
      if (cancelled) return;
      if (ok) {
        await reload();
        router.replace(next);
        router.refresh();
      } else {
        router.replace(`/login?next=${encodeURIComponent(next)}`);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [next, reload, router]);

  return (
    <p className="flex items-center gap-2 text-muted-foreground" role="status">
      <Loader2 className="size-4 animate-spin" /> Checking your session...
    </p>
  );
}
