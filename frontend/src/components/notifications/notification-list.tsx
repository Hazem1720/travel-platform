"use client";

import { useState } from "react";
import { CheckCheck, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { api, errorMessage, unwrap } from "@/lib/api/client";
import type { Schema } from "@/lib/api/types";
import { cn } from "@/lib/utils";

type Notification = Schema<"NotificationDto">;

// "2026-12-05T12:30:00.000Z" -> "5 Dec, 14:30" in the viewer's time zone.
const timeFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/**
 * GEN-01: one page of notifications with "Mark as read" and "Mark all as
 * read". A notification is unread while readAt is null. After a successful
 * request the rows update in place (no reload); a failed request shows a
 * toast and changes nothing (GEN-16).
 */
export function NotificationList({ initial }: { initial: Notification[] }) {
  const [items, setItems] = useState(initial);
  // The id being marked, or "all" while "Mark all as read" runs.
  const [pending, setPending] = useState<string | null>(null);

  const hasUnread = items.some((n) => n.readAt === null);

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
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="space-y-4">
      {hasUnread && (
        <div className="flex justify-end">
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
        </div>
      )}

      <ul className="divide-y rounded-xl border">
        {items.map((n) => {
          const unread = n.readAt === null;
          return (
            <li
              key={n._id}
              className={cn(
                "flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between",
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
                    className="text-sm text-muted-foreground"
                    suppressHydrationWarning
                  >
                    {timeFormat.format(new Date(n.createdAt))}
                  </time>
                </div>
              </div>
              {unread && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="self-start sm:self-center"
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
