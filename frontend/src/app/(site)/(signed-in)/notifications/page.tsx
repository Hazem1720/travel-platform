import type { Metadata } from "next";
import Link from "next/link";
import { BellOff } from "lucide-react";

import { EmptyState } from "@/components/common/empty-state";
import { PageHeader } from "@/components/common/page-header";
import { Pagination } from "@/components/common/pagination";
import { NotificationList } from "@/components/notifications/notification-list";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ApiError, errorMessage } from "@/lib/api/errors";
import { serverApi } from "@/lib/api/server";

// Rendering: Dynamic SSR (session): every user sees their own notifications,
// and the page in the URL (?page=2) decides which 10 are shown.
export const metadata: Metadata = { title: "Notifications" };

/** "?page=2" -> 2. Anything else (missing, "abc", "0", "-3", "1.5") -> 1. */
function parsePage(value: string | string[] | undefined): number {
  const raw = Array.isArray(value) ? value[0] : value;
  const page = Number(raw);
  return Number.isSafeInteger(page) && page >= 1 ? page : 1;
}

/**
 * GEN-01: the logged-in user's notifications, newest first, 10 per page,
 * with mark as read. GEN-04: a friendly empty state when there are none.
 */
export default async function NotificationsPage({
  searchParams,
}: PageProps<"/notifications">) {
  const page = parsePage((await searchParams).page);
  const api = await serverApi();
  // The page and the unread count (GEN-01) in parallel. The count covers
  // every page, so "Mark all as read" shows even when this page is all read.
  const [{ data, error, response }, unread] = await Promise.all([
    api.GET("/api/notifications", { params: { query: { page } } }),
    api.GET("/api/notifications/unread-count"),
  ]);

  return (
    <div>
      <PageHeader
        title="Notifications"
        description="Updates about your bookings, refunds, flight changes and account."
      />

      {!data ? (
        <Alert variant="destructive">
          <AlertTitle>Could not load your notifications</AlertTitle>
          <AlertDescription>
            {errorMessage(new ApiError(response.status, error))}
          </AlertDescription>
        </Alert>
      ) : data.meta.total === 0 ? (
        <EmptyState
          icon={BellOff}
          title="No notifications yet"
          description="When a booking is confirmed, cancelled or refunded, or a flight changes, you will see it here."
        />
      ) : data.data.length === 0 ? (
        // A page after the last one, e.g. ?page=999.
        <EmptyState
          icon={BellOff}
          title="Nothing on this page"
          description={`You have ${data.meta.total} notification${data.meta.total === 1 ? "" : "s"} on ${data.meta.totalPages} page${data.meta.totalPages === 1 ? "" : "s"}.`}
          action={
            <Button variant="outline" asChild>
              <Link href="/notifications">Go to the first page</Link>
            </Button>
          }
        />
      ) : (
        <>
          {/* key: a new page starts the list fresh instead of keeping the old rows. */}
          <NotificationList
            key={data.meta.page}
            initial={data.data}
            initialUnread={unread.data?.count ?? null}
          />
          <Pagination
            page={data.meta.page}
            totalPages={data.meta.totalPages}
            href={(p) =>
              p === 1 ? "/notifications" : `/notifications?page=${p}`
            }
            label="Notification pages"
          />
        </>
      )}
    </div>
  );
}
