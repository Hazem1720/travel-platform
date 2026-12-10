import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { Comments } from "@/components/blog/comments";
import { LikeButton } from "@/components/blog/like-button";
import { TripCard } from "@/components/itineraries/trip-card";
import { ReportButton } from "@/components/reports/report-button";
import { Button } from "@/components/ui/button";
import { publicApi } from "@/lib/api/server";
import { paragraphs, postDate, type Post } from "@/lib/blog";
import { initials } from "@/lib/itineraries/public";

// Rendering: ISR: the post is static and regenerated every 5 minutes; likes and comments are Client Components.
// Generated on the first visit, then served from the cache and regenerated
// in the background at most every 5 minutes. Nothing is prerendered at build
// time, so `next build` never needs the backend. Fetched with publicApi (no
// cookies) so the page can be cached.
export const revalidate = 300;
export function generateStaticParams() {
  return [];
}

async function loadPost(id: string): Promise<Post | null> {
  const { data, response } = await publicApi.GET("/api/posts/{id}", {
    params: { path: { id } },
  });
  return response.ok && data ? (data as unknown as Post) : null;
}

export async function generateMetadata({
  params,
}: PageProps<"/blog/[id]">): Promise<Metadata> {
  const post = await loadPost((await params).id);
  return { title: post?.title ?? "Blog post" };
}

/**
 * BLG-02: one story. Title, author and date, the photos, the text at a
 * reading measure, its tags, the attached trip (BLG-13), then likes, report
 * and comments, which need a login (ACC-10).
 */
export default async function BlogPostPage({
  params,
}: PageProps<"/blog/[id]">) {
  const { id } = await params;
  const post = await loadPost(id);
  if (!post) notFound();

  return (
    <article className="mx-auto max-w-3xl space-y-8">
      <Button variant="ghost" size="sm" asChild className="-ml-2">
        <Link href="/blog">
          <ArrowLeft /> Travel stories
        </Link>
      </Button>

      <header className="space-y-5">
        {post.tags.length > 0 && (
          <ul className="flex flex-wrap gap-1.5" aria-label="Tags">
            {post.tags.map((tag) => (
              <li key={tag}>
                <Link
                  href={`/blog?tag=${encodeURIComponent(tag)}`}
                  className="inline-flex rounded-full bg-secondary px-3 py-1 text-sm font-semibold text-secondary-foreground transition-colors duration-150 hover:bg-primary hover:text-primary-foreground"
                >
                  #{tag}
                </Link>
              </li>
            ))}
          </ul>
        )}
        <h1 className="text-[clamp(1.8rem,4vw,3.2rem)] leading-[1.05] font-extrabold text-balance">
          {post.title}
        </h1>
        <div className="flex items-center gap-3 border-y border-dashed py-3">
          <span
            aria-hidden
            className="grid size-10 shrink-0 place-items-center rounded-full bg-accent text-sm font-bold text-accent-foreground"
          >
            {initials(post.author.name)}
          </span>
          <span className="min-w-0">
            <Link
              href={`/authors/${post.author.id}`}
              className="block font-bold hover:underline"
            >
              {post.author.name}
            </Link>
            <time
              dateTime={post.publishedAt ?? post.createdAt}
              className="font-mono text-xs text-muted-foreground"
            >
              {postDate(post.publishedAt ?? post.createdAt)}
            </time>
          </span>
          {post.status === "Draft" && (
            <span className="ml-auto rounded-full bg-warning px-3 py-1 text-xs font-bold text-warning-foreground">
              Draft, only you can see it
            </span>
          )}
        </div>
      </header>

      {post.images.length > 0 && (
        <div
          className={
            post.images.length === 1
              ? "overflow-hidden rounded-[22px]"
              : "grid grid-cols-2 gap-3"
          }
        >
          {post.images.map((src, i) => (
            <div
              key={src}
              className={`overflow-hidden rounded-[18px] ${post.images.length > 1 && i === 0 ? "col-span-2" : ""}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={src}
                alt=""
                loading={i === 0 ? "eager" : "lazy"}
                className="aspect-[16/9] w-full object-cover"
              />
            </div>
          ))}
        </div>
      )}

      <div className="max-w-[68ch] space-y-5 text-lg leading-relaxed text-pretty">
        {paragraphs(post.body).map((p, i) => (
          <p key={i} className="whitespace-pre-line">
            {p}
          </p>
        ))}
      </div>

      {post.itinerary && (
        <section aria-labelledby="trip-title" className="space-y-3">
          <h2
            id="trip-title"
            className="font-sans text-lg font-bold tracking-normal"
          >
            The trip behind this story
          </h2>
          <div className="max-w-sm">
            <TripCard
              href={`/itineraries/${post.itinerary.id}`}
              route={post.itinerary.countries.join(" · ")}
              days={post.itinerary.dayCount}
              title={post.itinerary.title}
              line="Open the day-by-day plan and its budget."
              author={post.author.name}
              initials={initials(post.author.name)}
              figure="Itinerary"
            />
          </div>
        </section>
      )}

      <div className="flex flex-wrap items-center gap-2 border-y border-dashed py-4">
        <LikeButton postId={post._id} initialCount={post.likeCount} />
        <span className="flex-1" />
        <ReportButton targetType="post" targetId={post._id} />
      </div>

      {post.status !== "Draft" && (
        <Comments postId={post._id} initial={post.comments} />
      )}
    </article>
  );
}
