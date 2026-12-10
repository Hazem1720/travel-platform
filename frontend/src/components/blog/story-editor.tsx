"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { ImagePlus, Loader2, Send, Save, X } from "lucide-react";
import { toast } from "sonner";

import { FormField } from "@/components/common/form-field";
import { NativeSelect } from "@/components/common/native-select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ApiError, api, errorMessage, unwrap } from "@/lib/api/client";
import type { FieldErrors } from "@/lib/api/errors";
import { cn } from "@/lib/utils";

const tile =
  "h-11 rounded-xl border-transparent bg-muted px-4 font-semibold shadow-none dark:bg-muted";

const MAX_TAGS = 5;
const MAX_TAG = 30;
const MAX_IMAGES = 5;
const MAX_BYTES = 5 * 1024 * 1024;

export type EditablePost = {
  _id: string;
  title: string;
  body: string;
  tags: string[];
  images: string[];
  status: "Draft" | "Published";
  itineraryId?: string | null;
};

/** The upload route takes multipart files (GEN-08), so it uses fetch. */
async function uploadImages(postId: string, files: File[]) {
  const form = new FormData();
  for (const f of files) form.append("images", f);
  const res = await fetch(`/api/posts/${postId}/images`, {
    method: "POST",
    body: form,
  });
  if (!res.ok) {
    throw new ApiError(res.status, await res.json().catch(() => null));
  }
}

/**
 * BLG-01, BLG-04, BLG-08, BLG-10, BLG-13: write or edit a story. Title and
 * text are required; up to 5 tags; up to 5 photos (JPG or PNG, 5 MB each);
 * optionally one of my public trips. Saved as a draft or published.
 */
export function StoryEditor({
  post,
  trips,
  onDone,
}: {
  post?: EditablePost;
  trips: { id: string; title: string }[];
  onDone: () => void;
}) {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState(post?.title ?? "");
  const [body, setBody] = useState(post?.body ?? "");
  const [tags, setTags] = useState<string[]>(post?.tags ?? []);
  const [tagDraft, setTagDraft] = useState("");
  const [tripId, setTripId] = useState(post?.itineraryId ?? "");
  const [images, setImages] = useState<string[]>(post?.images ?? []);
  const [files, setFiles] = useState<File[]>([]);
  const [saving, setSaving] = useState<"Draft" | "Published" | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const id = post?._id ?? "new";
  const room = MAX_IMAGES - images.length - files.length;

  function addTag() {
    const tag = tagDraft.trim().replace(/^#/, "").toLowerCase();
    if (!tag || tags.includes(tag) || tags.length >= MAX_TAGS) return;
    setTags([...tags, tag.slice(0, MAX_TAG)]);
    setTagDraft("");
  }

  function pickFiles(list: FileList | null) {
    const picked = Array.from(list ?? []);
    const bad = picked.find(
      (f) =>
        !["image/jpeg", "image/png"].includes(f.type) || f.size > MAX_BYTES,
    );
    if (bad) {
      toast.error(`${bad.name}: use a JPG or PNG up to 5 MB.`);
      return;
    }
    setFiles((now) => [...now, ...picked].slice(0, MAX_IMAGES - images.length));
  }

  async function removeImage(url: string) {
    if (!post) return;
    try {
      await unwrap(
        api.DELETE("/api/posts/{id}/images/{imageId}", {
          params: { path: { id: post._id, imageId: url.split("/").pop()! } },
        }),
      );
      setImages((now) => now.filter((u) => u !== url));
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  async function save(status: "Draft" | "Published") {
    setSaving(status);
    setErrors({});
    const payload = {
      title: title.trim(),
      body: body.trim(),
      tags,
      status,
    };
    try {
      const saved = post
        ? await unwrap(
            api.PATCH("/api/posts/{id}", {
              params: { path: { id: post._id } },
              body: payload,
            }),
          )
        : await unwrap(api.POST("/api/posts", { body: payload }));
      const postId = (saved as unknown as { _id: string })._id;
      if (files.length) await uploadImages(postId, files);
      if ((post?.itineraryId ?? "") !== tripId) {
        await unwrap(
          api.PATCH("/api/posts/{id}/itinerary", {
            params: { path: { id: postId } },
            body: { itineraryId: tripId || null },
          }),
        );
      }
      toast.success(status === "Published" ? "Story published" : "Draft saved");
      router.refresh();
      onDone();
    } catch (err) {
      if (err instanceof ApiError) setErrors(err.fieldErrors);
      toast.error(errorMessage(err));
    } finally {
      setSaving(null);
    }
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save("Published");
      }}
      noValidate
      className="grid gap-5 rounded-[20px] border bg-card p-5 text-card-foreground sm:p-6"
    >
      <FormField label="Title" htmlFor={`s-title-${id}`} errors={errors.title}>
        <Input
          id={`s-title-${id}`}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          placeholder="Four days in Tokyo on a student budget"
          aria-invalid={!!errors.title}
          className={tile}
        />
      </FormField>

      <FormField
        label="Your story"
        htmlFor={`s-body-${id}`}
        errors={errors.body}
        hint="Leave a blank line between paragraphs."
      >
        <Textarea
          id={`s-body-${id}`}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          required
          aria-invalid={!!errors.body}
          className="min-h-48 text-base leading-relaxed"
        />
      </FormField>

      <div className="grid gap-5 md:grid-cols-2">
        <FormField
          label={`Tags (${tags.length}/${MAX_TAGS})`}
          htmlFor={`s-tag-${id}`}
          errors={errors.tags}
          hint="Press Enter to add. Up to 30 characters each."
        >
          <div className="grid gap-2">
            <Input
              id={`s-tag-${id}`}
              value={tagDraft}
              maxLength={MAX_TAG}
              disabled={tags.length >= MAX_TAGS}
              onChange={(e) => setTagDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === ",") {
                  e.preventDefault();
                  addTag();
                }
              }}
              placeholder={
                tags.length >= MAX_TAGS ? "Five tags is the most" : "japan"
              }
              className={tile}
            />
            {tags.length > 0 && (
              <ul className="flex flex-wrap gap-1.5">
                {tags.map((tag) => (
                  <li key={tag}>
                    <button
                      type="button"
                      onClick={() => setTags(tags.filter((t) => t !== tag))}
                      aria-label={`Remove the tag ${tag}`}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-secondary px-3 py-1 text-sm font-semibold text-secondary-foreground transition-colors duration-150 hover:bg-destructive/15"
                    >
                      #{tag} <X className="size-3.5" aria-hidden />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </FormField>

        <FormField
          label="Attach a trip (optional)"
          htmlFor={`s-trip-${id}`}
          hint={
            trips.length
              ? "Only your public trips can be attached."
              : "Make one of your trips public to attach it."
          }
        >
          <NativeSelect
            id={`s-trip-${id}`}
            value={tripId}
            onChange={(e) => setTripId(e.target.value)}
            disabled={!trips.length}
            className={tile}
          >
            <option value="">No trip</option>
            {trips.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))}
          </NativeSelect>
        </FormField>
      </div>

      <fieldset className="grid gap-2">
        <legend className="mb-2 text-sm font-medium">
          Photos ({images.length + files.length}/{MAX_IMAGES})
        </legend>
        <div className="flex flex-wrap gap-3">
          {images.map((url) => (
            <div
              key={url}
              className="relative size-24 overflow-hidden rounded-xl border"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={url} alt="" className="size-full object-cover" />
              <button
                type="button"
                onClick={() => removeImage(url)}
                aria-label="Remove this photo"
                className="absolute top-1 right-1 grid size-7 cursor-pointer place-items-center rounded-full bg-card/90 text-destructive shadow-sm"
              >
                <X className="size-4" />
              </button>
            </div>
          ))}
          {files.map((f, i) => (
            <div
              key={`${f.name}-${i}`}
              className="relative grid size-24 place-items-center overflow-hidden rounded-xl border-2 border-dashed px-2 text-center text-xs text-muted-foreground"
            >
              <span className="line-clamp-3 break-all">{f.name}</span>
              <button
                type="button"
                onClick={() => setFiles(files.filter((_, j) => j !== i))}
                aria-label={`Do not upload ${f.name}`}
                className="absolute top-1 right-1 grid size-7 cursor-pointer place-items-center rounded-full bg-card/90 text-destructive shadow-sm"
              >
                <X className="size-4" />
              </button>
            </div>
          ))}
          {room > 0 && (
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              className={cn(
                "grid size-24 cursor-pointer place-items-center rounded-xl border-2 border-dashed text-muted-foreground transition-colors duration-150 hover:border-primary hover:text-primary focus-visible:ring-4 focus-visible:ring-ring/50 focus-visible:outline-none",
              )}
            >
              <span className="grid justify-items-center gap-1 text-xs font-semibold">
                <ImagePlus className="size-6" aria-hidden />
                Add photo
              </span>
            </button>
          )}
        </div>
        <input
          ref={fileInput}
          type="file"
          accept="image/jpeg,image/png"
          multiple
          hidden
          onChange={(e) => {
            pickFiles(e.target.files);
            e.target.value = "";
          }}
        />
        <p className="text-sm text-muted-foreground">
          JPG or PNG, up to 5 MB each. New photos upload when you save.
        </p>
      </fieldset>

      <div className="flex flex-wrap gap-2 border-t border-dashed pt-5">
        <Button
          type="submit"
          variant="accent"
          disabled={!!saving || !title.trim() || !body.trim()}
          className="font-bold"
        >
          {saving === "Published" ? (
            <Loader2 className="animate-spin" />
          ) : (
            <Send />
          )}
          {post?.status === "Published" ? "Save and keep published" : "Publish"}
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={!!saving || !title.trim() || !body.trim()}
          onClick={() => save("Draft")}
        >
          {saving === "Draft" ? <Loader2 className="animate-spin" /> : <Save />}
          {post?.status === "Published" ? "Unpublish to draft" : "Save draft"}
        </Button>
        <Button type="button" variant="ghost" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
