// Image uploads (GEN-08): multipart files under the field "images", which
// the typed API client does not build, so these use fetch on the same-origin
// /api proxy (the session cookie goes with it).
import { ApiError } from "@/lib/api/errors";

/** JPG or PNG, at most 5 MB each (backend uploads/image-file.ts). */
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

/** The first file that would be refused, with why, or null. */
export function badImage(files: File[]): string | null {
  const bad = files.find(
    (f) =>
      !["image/jpeg", "image/png"].includes(f.type) || f.size > MAX_IMAGE_BYTES,
  );
  return bad ? `${bad.name}: use a JPG or PNG up to 5 MB.` : null;
}

/** POST the files to an upload route such as /api/posts/{id}/images. */
export async function uploadImages(path: string, files: File[]) {
  const form = new FormData();
  for (const f of files) form.append("images", f);
  const res = await fetch(path, { method: "POST", body: form });
  if (!res.ok) {
    throw new ApiError(res.status, await res.json().catch(() => null));
  }
}
