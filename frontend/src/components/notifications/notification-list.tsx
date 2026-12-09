"use client";

import { useEffect, useState } from "react";
import { CheckCheck, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { setUnreadCount } from "@/components/notifications/unread-count";
import { Button } from "@/components/ui/button";
import { api, errorMessage, unwrap } from "@/lib/api/client";
import type { Schema } from "@/lib/api/types";
import { cn } from "@/lib/utils";

type Notification = Schema<"NotificationDto">;

// "2026-12-05T12:30:00.000Z" -> "5 Dec, 14:30" in the viewer's time zone,
// with the year added when it is not this year ("5 Dec 2025, 14:30").
const clock = {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
} as const;
const thisYearFormat = new Intl.DateTimeFormat("en-GB", clock);
const otherYearFormat = new Intl.DateTimeFormat("en-GB", {
  ...clock,
  year: "numeric",
});

function formatTime(iso: string): string {
  const date = new Date(iso);
  const format =
    date.getFullYear() === new Date().getFullYear()
      ? thisYearFormat
      : otherYearFormat;
  return format.format(date);
}

/**
 * GEN-01: one page of notifications with "Mark as read" and "Mark all as
 * read". A notification is unread while readAt is null. After a successful
 * request the rows update in place (no reload); a failed request shows a
 * toast and changes nothing (GEN-16).
 */
export function NotificationList({
  initial,
  initialUnread,
}: {
  initial: Notification[];
  /** Unread across every page (GEN-01); null if the count request failed. */
  initialUnread: number | null;
}) {
  const [items, setItems] = useState(initial);
  // The id being marked, or "all" while "Mark all as read" runs.
  const [pending, setPending] = useState<string | null>(null);
  // Without the server count, fall back to this page's unread rows.
  const [unread, setUnread] = useState(
    () => initialUnread ?? initial.filter((n) => n.readAt === null).length,
  );

  // The header shows the same count; keep it in step with this page.
  useEffect(() => {
    setUnreadCount(unread);
  }, [unread]);

  async function markRead(id: string) {
    setPending(id);
    try {
      const updated = await unwrap(
        api.PATCH("/api/notifications/{id}/read", {
          params: { path: { id } },
        }),
      );
      setItems((list) =>
        list.map((n) => (n._id === id ? { ...n, readAt: updated.readAt } : n)),
      );
      setUnread((u) => Math.max(0, u - 1));
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setPending(null);
    }
  }

  async function markAllRead() {
    setPending("all");
    try {
      await unwrap(api.PATCH("/api/notifications/read-all"));
      const now = new Date().toISOString();
      setItems((list) => list.map((n) => ({ ...n, readAt: n.readAt ?? now })));
      setUnread(0);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex min-h-9 flex-wrap items-center justify-between gap-3">
        {/* Mono figures (Departures Board Rule); read out when it changes. */}
        <p
          aria-live="polite"
          className="font-mono text-[13px] font-semibold text-muted-foreground tabular-nums"
        >
          {unread ? `${unread} unread` : "All read"}
        </p>
        {unread > 0 && (
          <Button
            variant="outline"
            size="sm"
            onClick={markAllRead}
            disabled={pending !== null}
          >
            {pending === "all" ? (
              <Loader2 className="animate-spin" />
            ) : (
              <CheckCheck />
            )}
            Mark all as read
          </Button>
        )}
      </div>

      {/* One paper card with dashed rules between rows, like the profile details. */}
      <ul className="divide-y divide-dashed overflow-hidden rounded-[20px] border bg-card text-card-foreground">
        {items.map((n) => {
          const unread = n.readAt === null;
          return (
            <li
              key={n._id}
              className={cn(
                "flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6",
                unread && "bg-secondary/40",
              )}
            >
              <div className="flex min-w-0 items-start gap-3">
                <span
                  className={cn(
                    "mt-1.5 size-2 shrink-0 rounded-full",
                    unread ? "bg-primary" : "bg-transparent",
                  )}
                  aria-hidden
                />
                <div className="min-w-0 space-y-1">
                  <p
                    className={cn(
                      "break-words",
                      unread ? "font-semibold" : "text-muted-foreground",
                    )}
                  >
                    {unread && <span className="sr-only">Unread: </span>}
                    {n.message}
                  </p>
                  {/* The server and the browser can be in different time
                      zones; the browser's (the viewer's) time wins. */}
                  <time
                    dateTime={n.createdAt}
                    className="font-mono text-[12px] font-semibold text-muted-foreground tabular-nums"
                    suppressHydrationWarning
                  >
                    {formatTime(n.createdAt)}
                  </time>
                </div>
              </div>
              {/* ml-2 on phones: the label lines up with the message above. */}
              {unread && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="ml-2 self-start sm:ml-0 sm:self-center"
                  onClick={() => markRead(n._id)}
                  disabled={pending !== null}
                >
                  {pending === n._id && <Loader2 className="animate-spin" />}
                  Mark as read
                </Button>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
