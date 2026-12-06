"use client";

import { useState } from "react";
import { Download, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { api, errorMessage } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";

/**
 * FLT-23: downloads the e-ticket PDF. Fetched with the API client (so an
 * expired access token is renewed first) and saved from a blob.
 */
export function ETicketButton({
  bookingId,
  reference,
}: {
  bookingId: string;
  reference: string;
}) {
  const [pending, setPending] = useState(false);

  async function download() {
    setPending(true);
    try {
      const { data, error, response } = await api.GET(
        "/api/flight-bookings/{id}/e-ticket",
        { params: { path: { id: bookingId } }, parseAs: "blob" },
      );
      if (!response.ok || !data) throw new ApiError(response.status, error);
      const url = URL.createObjectURL(data as Blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `e-ticket-${reference}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setPending(false);
    }
  }

  return (
    <Button onClick={download} disabled={pending}>
      {pending ? <Loader2 className="animate-spin" /> : <Download />}
      Download e-ticket
    </Button>
  );
}
