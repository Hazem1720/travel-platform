"use client";

import { usePathname } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";

import { useSession } from "@/components/providers/session-provider";
import { api } from "@/lib/api/client";
import type { Role } from "@/lib/api/types";

// GEN-01: the unread notification count, shown in the header and on the
// notifications page. One shared value, so the header and the page never
// disagree and the header sends one request per page view, not one per
// component. Fetched again on every navigation (no timer, so an idle tab
// does not keep the session alive); the notifications page sets it directly
// after "Mark as read".

/** Roles that receive notifications: travellers, and moderators (provider suspended). */
export const NOTIFIED_ROLES: Role[] = [
  "user",
  "airline_moderator",
  "hotel_moderator",
];

let count: number | null = null;
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

/** Sets the shared count, e.g. after marking notifications as read. */
export function setUnreadCount(next: number | null) {
  if (next === count) return;
  count = next;
  emit();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * Fetches the count now, e.g. after an action that creates a notification
 * (cancelling a booking). A failed request keeps the last value.
 */
export async function refreshUnreadCount(): Promise<void> {
  try {
    const { data } = await api.GET("/api/notifications/unread-count");
    if (data) setUnreadCount(data.count);
  } catch {
    // Keep the last value.
  }
}

/** The current count, or null while unknown or logged out. Read-only. */
export function useUnreadCount(): number | null {
  return useSyncExternalStore(
    subscribe,
    () => count,
    () => null,
  );
}

/**
 * Keeps the shared count fresh: call once, in the header. Fetches when the
 * user or the page changes; a failed request keeps the last value.
 */
export function useUnreadCountSync() {
  const { user } = useSession();
  const pathname = usePathname();
  const notified = !!user && NOTIFIED_ROLES.includes(user.role);

  useEffect(() => {
    if (!notified) {
      setUnreadCount(null);
      return;
    }
    let cancelled = false;
    api
      .GET("/api/notifications/unread-count")
      .then(({ data }) => {
        if (!cancelled && data) setUnreadCount(data.count);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [notified, user?.id, pathname]);
}
