import type { Metadata } from "next";
import Link from "next/link";
import { NotebookPen, Search, X } from "lucide-react";

import { EmptyState } from "@/components/common/empty-state";
import { PageHeader } from "@/components/common/page-header";
import { Pagination } from "@/components/common/pagination";
import { PostCard } from "@/components/blog/post-card";
import { Alert, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { publicApi } from "@/lib/api/server";
import type { PostPage } from "@/lib/blog";

// Rendering: Dynamic SSR: list and search depend on the URL (?q=, ?tag=, ?page=).
export const metadata: Metadata = { title: "Travel stories" };

type Params = Record<string, string | string[] | undefined>;

function one(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
}

/**
 * BLG-02, BLG-08, BLG-09: published stories, newest first; by tag; or a
 * search by a word in the title, a tag or the author's name (ordered by
 * likes and comments). A plain GET form: every search is a link.
 */
export default async function BlogPage({ searchParams }: PageProps<"/blog">) {
  const params: Params = await searchParams;
  const q = one(params.q);
  const tag = one(params.tag);
  const page = Math.max(1, Number(one(params.page)) || 1);

  const { data, response } = await publicApi.GET("/api/posts", {
    params: {
      query: {
        search: q || undefined,
        tag: tag || undefined,
        page,
        limit: 10,
      },
    },
  });
  const list = response.ok ? (data as unknown as PostPage) : null;

  const href = (changes: { q?: string; tag?: string; page?: number }) => {
    const next = { q, tag, page: 1, ...changes };
    const query = new URLSearchParams();
    if (next.q) query.set("q", next.q);
    if (next.tag) query.set("tag", next.tag);
    if (next.page > 1) query.set("page", String(next.page));
    const s = query.toString();
    return s ? `/blog?${s}` : "/blog";
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Travel stories"
        description="What travellers saw, ate and would do again. Search by place, tag or author."
        actions={
          <Button asChild>
            <Link href="/my/posts">
              <NotebookPen /> Write a story
            </Link>
          </Button>
        }
      />

      <form
        action="/blog"
        method="get"
        role="search"
        className="flex flex-wrap items-center gap-3 rounded-[20px] border bg-card p-3 sm:p-4"
      >
        {tag && <input type="hidden" name="tag" value={tag} />}
        <label htmlFor="q" className="sr-only">
          Search stories
        </label>
        <Input
          id="q"
          name="q"
          type="search"
          defaultValue={q}
          placeholder="Search by title, tag or author"
          className="h-11 min-w-0 flex-1 rounded-xl border-transparent bg-muted px-4 font-semibold shadow-none dark:bg-muted"
        />
        <Button type="submit" className="h-11 rounded-xl px-5 font-bold">
          <Search /> Search
        </Button>
      </form>

      {(q || tag) && (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-muted-foreground">Showing</span>
          {tag && (
            <Link
              href={href({ tag: "" })}
              className="inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1 font-semibold text-primary-foreground"
              aria-label={`Remove the tag ${tag}`}
            >
              #{tag} <X className="size-3.5" aria-hidden />
            </Link>
          )}
          {q && (
            <Link
              href={href({ q: "" })}
              className="inline-flex items-center gap-1 rounded-full bg-secondary px-3 py-1 font-semibold text-secondary-foreground"
              aria-label={`Clear the search ${q}`}
            >
              &ldquo;{q}&rdquo; <X className="size-3.5" aria-hidden />
            </Link>
          )}
        </div>
      )}

      {!list ? (
        <Alert variant="destructive">
          <AlertTitle>The stories could not be loaded. Try again.</AlertTitle>
        </Alert>
      ) : list.data.length ? (
        <section aria-label="Stories" className="space-y-5">
          <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {list.data.map((post) => (
              <li key={post._id}>
                <PostCard post={post} />
              </li>
            ))}
          </ul>
          <Pagination
            page={list.meta.page}
            totalPages={list.meta.totalPages}
            href={(p) => href({ page: p })}
          />
        </section>
      ) : (
        <EmptyState
          icon={NotebookPen}
          title={q || tag ? "No results found" : "No stories yet"}
          description={
            q || tag
              ? "Try another word or tag."
              : "Be the first to tell how a trip went."
          }
          action={
            q || tag ? (
              <Button variant="outline" asChild>
                <Link href="/blog">See all stories</Link>
              </Button>
            ) : (
              <Button asChild>
                <Link href="/my/posts">Write a story</Link>
              </Button>
            )
          }
        />
      )}
    </div>
  );
}
