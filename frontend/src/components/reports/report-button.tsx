"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Flag, Loader2 } from "lucide-react";
import { toast } from "sonner";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/common/form-field";
import { useSession } from "@/components/providers/session-provider";
import { Textarea } from "@/components/ui/textarea";
import { ApiError, api, errorMessage, unwrap } from "@/lib/api/client";

type ReportTargetType = "post" | "comment" | "review" | "itinerary";

type ReportButtonProps = {
  targetType: ReportTargetType;
  targetId: string;
};

/** Allows a signed-in user to report content once (GEN-09). */
export function ReportButton({ targetType, targetId }: ReportButtonProps) {
  const { user } = useSession();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [pending, setPending] = useState(false);
  const [reasonErrors, setReasonErrors] = useState<string[]>([]);

  function closeDialog(nextOpen: boolean) {
    if (pending) return;
    setOpen(nextOpen);
    if (!nextOpen) {
      setReason("");
      setReasonErrors([]);
    }
  }

  async function submitReport() {
    const trimmedReason = reason.trim();
    if (!trimmedReason || pending) return;

    setPending(true);
    setReasonErrors([]);

    try {
      await unwrap(
        api.POST("/api/reports", {
          body: { targetType, targetId, reason: trimmedReason },
        }),
      );

      setOpen(false);
      setReason("");
      toast.success("Thanks, a moderator will review it");
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        // Nothing left to do in the dialog: close it.
        setOpen(false);
        setReason("");
        toast.error("You already reported this");
      } else if (err instanceof ApiError && err.status === 404) {
        setOpen(false);
        setReason("");
        toast.error(errorMessage(err));
      } else if (err instanceof ApiError && err.fieldErrors.reason?.length) {
        setReasonErrors(err.fieldErrors.reason);
      } else {
        toast.error(errorMessage(err));
      }
    } finally {
      setPending(false);
    }
  }

  if (user === undefined) {
    return (
      <Button type="button" variant="ghost" size="sm" disabled>
        <Flag aria-hidden />
        Report
      </Button>
    );
  }

  if (!user) {
    return (
      <Button asChild variant="ghost" size="sm">
        <Link href={`/login?next=${encodeURIComponent(pathname || "/")}`}>
          <Flag aria-hidden />
          Report
        </Link>
      </Button>
    );
  }

  return (
    // The button is the dialog's trigger, so focus returns to it on close.
    <Dialog open={open} onOpenChange={closeDialog}>
      <DialogTrigger asChild>
        <Button type="button" variant="ghost" size="sm">
          <Flag aria-hidden />
          Report
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Report this content</DialogTitle>
          <DialogDescription>
            Tell us why you are reporting this content. A moderator will review
            your report.
          </DialogDescription>
        </DialogHeader>

        <FormField label="Reason" htmlFor="report-reason" errors={reasonErrors}>
          <Textarea
            id="report-reason"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="Describe the issue..."
            aria-invalid={reasonErrors.length > 0}
            disabled={pending}
            rows={4}
          />
        </FormField>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => closeDialog(false)}
            disabled={pending}
          >
            Cancel
          </Button>

          <Button
            type="button"
            onClick={submitReport}
            disabled={!reason.trim() || pending}
          >
            {pending && <Loader2 className="animate-spin" aria-hidden />}
            Send
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
