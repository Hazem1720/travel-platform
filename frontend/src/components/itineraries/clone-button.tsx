"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Copy, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { useSession } from "@/components/providers/session-provider";
import { Button } from "@/components/ui/button";
import { api, errorMessage, unwrap } from "@/lib/api/client";

/**
 * ITN-21: copy a public itinerary into my own Private one, with every day,
 * activity and budget, crediting the author. Guests are sent to log in
 * first and come back here. Only travellers can plan trips.
 */
export function CloneButton({
  itineraryId,
  ownerId,
}: {
  itineraryId: string;
  ownerId: string;
}) {
  const { user } = useSession();
  const router = useRouter();
  const [pending, setPending] = useState(false);

  if (user === undefined) {
    return (
      <Button variant="accent" disabled>
        <Copy /> Copy to my trips
      </Button>
    );
  }
  if (!user) {
    return (
      <Button variant="accent" asChild>
        <Link
          href={`/login?next=${encodeURIComponent(`/itineraries/${itineraryId}`)}`}
        >
          <Copy /> Log in to copy
        </Link>
      </Button>
    );
  }
  if (user.role !== "user" || user.id === ownerId) return null;

  async function clone() {
    setPending(true);
    try {
      const copy = await unwrap(
        api.POST("/api/itineraries/{id}/clone", {
          params: { path: { id: itineraryId } },
        }),
      );
      toast.success("Copied to your trips. It is private until you share it.");
      router.push(`/my/itineraries/${(copy as { _id: string })._id}`);
    } catch (err) {
      toast.error(errorMessage(err));
      setPending(false);
    }
  }

  return (
    <Button variant="accent" onClick={clone} disabled={pending}>
      {pending ? <Loader2 className="animate-spin" /> : <Copy />}
      Copy to my trips
    </Button>
  );
}
