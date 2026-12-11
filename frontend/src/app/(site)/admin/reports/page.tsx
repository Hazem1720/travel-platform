import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Flag } from "lucide-react";

import { ReportActions } from "@/components/admin/report-actions";
import { EmptyState } from "@/components/common/empty-state";
import { PageHeader } from "@/components/common/page-header";
import { Pagination } from "@/components/common/pagination";
import { Alert, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { ApiError } from "@/lib/api/errors";
import { serverApi } from "@/lib/api/server";
import { requireUser } from "@/lib/auth/session";
import { postDate } from "@/lib/blog";
import { cn } from "@/lib/utils";

// Rendering: Dynamic SSR (session).
export const metadata: Metadata = { title: "Reports" };

type TargetType = "post" | "comment" | "review" | "itinerary";

type Report = {
  _id: string;
  targetType: TargetType;
  targetId: string;
  reason: string;
  createdAt: string;
  resolution?: "dismissed" | "hidden" | "deleted";
  resolvedAt?: string;
};

// F39: what the admin decided, on a closed report.
const OUTCOME: Record<
  NonNullable<Report["resolution"]>,
  { label: string; variant: "secondary" | "warning" | "destructive" }
> = {
  dismissed: { label: "Dismissed", variant: "secondary" },
  hidden: { label: "Hidden", variant: "warning" },
  deleted: { label: "Deleted", variant: "destructive" },
};

const TABS = [
  { value: "open", label: "Open" },
  { value: "closed", label: "History" },
] as const;

type Content = {
  _id: string;
  hidden?: boolean;
  title?: string;
  body?: string;
  text?: string;
  rating?: number;
  postId?: string;
  hotelId?: string;
};

const LABEL: Record<TargetType, string> = {
  post: "Story",
  comment: "Comment",
  review: "Review",
  itinerary: "Trip",
};

/** Where the reported thing lives on the site, to open it in context. */
function linkFor(type: TargetType, c: Content): string | null {
  // GEN-10: a hidden story is only readable through its private view.
  if (type === "post")
    return c.hidden ? `/blog/${c._id}/private` : `/blog/${c._id}`;
  if (type === "itinerary") return `/itineraries/${c._id}`;
  if (type === "comment" && c.postId) return `/blog/${c.postId}`;
  if (type === "review" && c.hotelId) return `/hotels/${c.hotelId}`;
  return null;
}

/**
 * GEN-10: the open reports, newest first; F39: the closed ones as history,
 * with what was decided and when. Each shows what was reported,
 * the reporter's reason and how many open reports the content has, with
 * Dismiss, Hide or Delete.
 */
export default async function ReportsPage({
  searchParams,
}: PageProps<"/admin/reports">) {
  await requireUser(["admin"]);
  const params = await searchParams;
  const page = Math.max(1, Number(params.page) || 1);
  const status = params.status === "closed" ? "closed" : "open";
  const closed = status === "closed";

  const api = await serverApi();
  const { data, error, response } = await api.GET("/api/admin/reports", {
    params: { query: { page, limit: 10, status } },
  });
  const apiError = response.ok ? null : new ApiError(response.status, error);
  const list = data as unknown as
    | {
        data: Report[];
        meta: { page: number; total: number; totalPages: number };
      }
    | undefined;
  const reports = list?.data ?? [];

  // The reported content itself (hidden included), one call per report.
  const contents = new Map<
    string,
    { content: Content; openReports: number } | null
  >();
  await Promise.all(
    reports.map(async (r) => {
      const res = await api.GET("/api/admin/content/{type}/{id}", {
        params: { path: { type: r.targetType, id: r.targetId } },
      });
      contents.set(
        r._id,
        res.response.ok
          ? (res.data as unknown as { content: Content; openReports: number })
          : null,
      );
    }),
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports"
        description="Content people reported, newest first. Hidden content stays visible to its author and admins only."
      />

      <nav
        aria-label="Report status"
        className="flex w-fit gap-1 rounded-xl bg-muted p-1"
      >
        {TABS.map((t) => (
          <Link
            key={t.value}
            href={
              t.value === "open"
                ? "/admin/reports"
                : "/admin/reports?status=closed"
            }
            aria-current={status === t.value ? "page" : undefined}
            className={cn(
              "inline-flex min-h-11 items-center rounded-lg px-4 text-sm font-bold transition-colors duration-150 ease-out focus-visible:ring-4 focus-visible:ring-ring/50 focus-visible:outline-none sm:min-h-9",
              status === t.value
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {t.label}
          </Link>
        ))}
      </nav>

      {apiError && (
        <Alert variant="destructive">
          <AlertTitle>{apiError.message}</AlertTitle>
        </Alert>
      )}

      {list &&
        (reports.length ? (
          <section
            aria-label={closed ? "Closed reports" : "Open reports"}
            className="space-y-4"
          >
            <p className="text-sm text-muted-foreground">
              {list.meta.total} {closed ? "closed" : "open"} report
              {list.meta.total === 1 ? "" : "s"}.
            </p>
            <ul className="grid gap-4">
              {reports.map((r) => {
                const found = contents.get(r._id);
                const c = found?.content;
                const preview = c ? (c.title ?? c.body ?? c.text ?? "") : null;
                const href = c ? linkFor(r.targetType, c) : null;
                return (
                  <li
                    key={r._id}
                    className="grid gap-4 rounded-[20px] border bg-card p-5 text-card-foreground"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="outline">{LABEL[r.targetType]}</Badge>
                      {c?.hidden && <Badge variant="secondary">Hidden</Badge>}
                      {closed && r.resolution && (
                        <Badge variant={OUTCOME[r.resolution].variant}>
                          {OUTCOME[r.resolution].label}
                        </Badge>
                      )}
                      {!closed && found && found.openReports > 1 && (
                        <Badge variant="warning">
                          {found.openReports} open reports
                        </Badge>
                      )}
                      <span className="ml-auto font-mono text-xs text-muted-foreground">
                        Reported {postDate(r.createdAt)}
                        {closed &&
                          r.resolvedAt &&
                          ` · closed ${postDate(r.resolvedAt)}`}
                      </span>
                    </div>

                    <blockquote className="rounded-xl bg-muted px-4 py-3">
                      {preview === null ? (
                        <p className="text-muted-foreground">
                          The content is no longer there.
                        </p>
                      ) : (
                        <>
                          {r.targetType === "review" && c?.rating && (
                            <p className="font-mono text-xs text-muted-foreground">
                              Rated {c.rating} of 5
                            </p>
                          )}
                          <p className="line-clamp-4 text-pretty whitespace-pre-line">
                            {preview || "(no text)"}
                          </p>
                        </>
                      )}
                    </blockquote>

                    <p className="flex gap-2 text-sm">
                      <Flag
                        className="mt-0.5 size-4 shrink-0 text-destructive"
                        aria-hidden
                      />
                      <span>
                        <span className="font-semibold">
                          Why it was reported:{" "}
                        </span>
                        {r.reason}
                      </span>
                    </p>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-dashed pt-4">
                      {href ? (
                        <Link
                          href={href}
                          className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
                        >
                          Open in context <ArrowRight className="size-3.5" />
                        </Link>
                      ) : (
                        <span />
                      )}
                      {!closed && (
                        <ReportActions
                          reportId={r._id}
                          what={LABEL[r.targetType].toLowerCase()}
                        />
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
            <Pagination
              page={list.meta.page}
              totalPages={list.meta.totalPages}
              href={(p) => {
                const q = new URLSearchParams();
                if (closed) q.set("status", "closed");
                if (p > 1) q.set("page", String(p));
                const qs = q.toString();
                return `/admin/reports${qs ? `?${qs}` : ""}`;
              }}
            />
          </section>
        ) : (
          <EmptyState
            icon={Flag}
            title={closed ? "No closed reports yet" : "No open reports"}
            description={
              closed
                ? "Reports you dismiss, or whose content you hide or delete, are kept here."
                : "When someone reports a story, comment, review or trip, it shows up here."
            }
          />
        ))}
    </div>
  );
}
