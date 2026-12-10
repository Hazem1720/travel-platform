// ACC-10, GEN-15: a guest sent to /login?next=... should see why they are
// there and that they will come back. The path in `next` (already checked by
// safeNext) says what they were doing; anything not listed keeps the general
// line. A prefix ending in "/" matches only the pages below it.
const REASONS: [prefix: string, reason: string][] = [
  [
    "/flights/book",
    "Log in to book this flight. You'll come straight back to your fare.",
  ],
  [
    "/hotels/book",
    "Log in to book these rooms. You'll come straight back to your stay.",
  ],
  ["/bookings", "Log in to see your bookings."],
  ["/my/itineraries", "Log in to plan a trip. You'll land in My trips."],
  ["/my/posts", "Log in to write a story."],
  ["/itineraries/", "Log in to copy or report this trip."],
  ["/blog/", "Log in to like, comment on or report this story."],
];

export const DEFAULT_LOGIN_REASON =
  "Log in to book, plan and share your trips.";

export function loginReason(next: string | null): string {
  if (!next) return DEFAULT_LOGIN_REASON;
  const path = next.split(/[?#]/)[0];
  const hit = REASONS.find(([prefix]) =>
    prefix.endsWith("/")
      ? path.startsWith(prefix) && path.length > prefix.length
      : path === prefix || path.startsWith(`${prefix}/`),
  );
  return hit ? hit[1] : DEFAULT_LOGIN_REASON;
}
