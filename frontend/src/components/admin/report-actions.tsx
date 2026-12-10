"use client";

import { Check, EyeOff, Trash2 } from "lucide-react";

import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { useMutate } from "@/components/itineraries/use-mutate";
import { Button } from "@/components/ui/button";
import { api, unwrap } from "@/lib/api/client";

/**
 * GEN-10: settle one open report: dismiss it (the content stays), hide the
 * content (only its author and admins still see it), or delete the content.
 * Deleting asks first; it cannot be undone.
 */
export function ReportActions({
  reportId,
  what,
}: {
  reportId: string;
  what: string;
}) {
  const { run, pending } = useMutate();
  const resolve = (action: "dismiss" | "hide" | "delete", done: string) =>
    run(
      () =>
        unwrap(
          api.PATCH("/api/admin/reports/{id}", {
            params: { path: { id: reportId } },
            body: { action },
          }),
        ),
      done,
    );

  return (
    <div className="flex flex-wrap gap-1.5">
      <Button
        variant="outline"
        size="sm"
        disabled={pending}
        onClick={() =>
          resolve("dismiss", "Report dismissed; the content stays")
        }
      >
        <Check /> Dismiss
      </Button>
      <Button
        variant="outline"
        size="sm"
        disabled={pending}
        onClick={() =>
          resolve("hide", `The ${what} is hidden from everyone but its author`)
        }
      >
        <EyeOff /> Hide {what}
      </Button>
      <ConfirmDialog
        title={`Delete this ${what}?`}
        description="It is removed for everyone, its author included. This cannot be undone."
        confirmLabel={`Delete ${what}`}
        onConfirm={async () => {
          await resolve("delete", `The ${what} was deleted`);
        }}
      >
        <Button variant="ghost" size="sm" className="text-destructive">
          <Trash2 /> Delete {what}
        </Button>
      </ConfirmDialog>
    </div>
  );
}
