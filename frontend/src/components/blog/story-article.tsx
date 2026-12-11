import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { Comments } from "@/components/blog/comments";
import { LikeButton } from "@/components/blog/like-button";
import { TripCard } from "@/components/itineraries/trip-card";
import { ReportButton } from "@/components/reports/report-button";
import { Button } from "@/components/ui/button";
import { paragraphs, postDate, type Post } from "@/lib/blog";
import { initials } from "@/lib/itineraries/public";

/**
 * BLG-02: one story. Title, author and date, the photos, the text at a
 * reading measure, its tags, the attached trip (BLG-13), then likes, report
 * and comments, which need a login (ACC-10). Shared by the cached public page
 * and the private view of a draft or hidden story (GEN-10).
 */
export function StoryArticle({ post }: { post: Post & { hidden?: boolean } }) {
  const note = post.hidden
    ? "Hidden by a moderator, only you and admins can see it"
    : post.status === "Draft"
      ? "Draft, only you can see it"
      : null;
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
          {note && (
            <span className="ml-auto rounded-full bg-warning px-3 py-1 text-xs font-bold text-warning-foreground">
              {note}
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
              figure="Trip"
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
