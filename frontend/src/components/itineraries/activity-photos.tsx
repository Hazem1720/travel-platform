"use client";

import { useRef, useState } from "react";
import { ImagePlus, Loader2, X } from "lucide-react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { useMutate } from "@/components/itineraries/use-mutate";
import { api, errorMessage, unwrap } from "@/lib/api/client";
import { badImage, uploadImages } from "@/lib/upload";

const MAX = 5;

/**
 * ITN-12 / GEN-08: an activity's photos as a strip of thumbnails, with one
 * button to add JPG or PNG files (5 MB each, 5 per activity) and an x on
 * each to remove it.
 */
export function ActivityPhotos({
  activityId,
  name,
  images,
}: {
  activityId: string;
  name: string;
  images: string[];
}) {
  const { run, pending } = useMutate();
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const room = MAX - images.length;

  async function add(files: File[]) {
    const bad = badImage(files);
    if (bad) return toast.error(bad);
    setUploading(true);
    try {
      await run(() =>
        uploadImages(
          `/api/activities/${activityId}/images`,
          files.slice(0, room),
        ),
      );
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="mt-2 flex flex-wrap items-center gap-2 pl-[calc(3.5rem+0.75rem)]">
      {images.map((url) => (
        <span
          key={url}
          className="relative size-16 overflow-hidden rounded-lg border"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={url} alt="" className="size-full object-cover" />
          <ConfirmDialog
            title={`Remove this photo of ${name}?`}
            description="This cannot be undone."
            confirmLabel="Remove photo"
            onConfirm={async () => {
              await run(() =>
                unwrap(
                  api.DELETE("/api/activities/{id}/images/{imageId}", {
                    params: {
                      path: { id: activityId, imageId: url.split("/").pop()! },
                    },
                  }),
                ),
              );
            }}
          >
            <button
              type="button"
              disabled={pending}
              aria-label={`Remove a photo of ${name}`}
              className="absolute top-0.5 right-0.5 grid size-6 cursor-pointer place-items-center rounded-full bg-card/90 text-destructive shadow-sm"
            >
              <X className="size-3.5" />
            </button>
          </ConfirmDialog>
        </span>
      ))}
      {room > 0 && (
        <button
          type="button"
          disabled={uploading}
          onClick={() => input.current?.click()}
          aria-label={`Add photos of ${name}`}
          className="grid size-16 cursor-pointer place-items-center rounded-lg border-2 border-dashed text-muted-foreground transition-colors duration-150 hover:border-primary hover:text-primary focus-visible:ring-4 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          {uploading ? (
            <Loader2 className="size-5 animate-spin" />
          ) : (
            <ImagePlus className="size-5" aria-hidden />
          )}
        </button>
      )}
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png"
        multiple
        hidden
        onChange={(e) => {
          add(Array.from(e.target.files ?? []));
          e.target.value = "";
        }}
      />
    </div>
  );
}
