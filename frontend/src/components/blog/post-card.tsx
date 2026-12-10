import Link from "next/link";
import { Heart, MessageCircle } from "lucide-react";

import { postDate, type PostSummary } from "@/lib/blog";
import { initials } from "@/lib/itineraries/public";

/**
 * One story in the list (BLG-02, BLG-09): a paper card with the first photo
 * (when the author added one), the title, the excerpt, clickable tags, and
 * the author with the date and counts under a dashed rule, like a trip card.
 */
export function PostCard({ post }: { post: PostSummary }) {
  return (
    <article className="group relative grid h-full grid-rows-[auto_1fr_auto] overflow-hidden rounded-[20px] border bg-card text-card-foreground transition-[translate,box-shadow] duration-300 ease-out focus-within:ring-2 focus-within:ring-ring hover:-translate-y-1 hover:shadow-[0_30px_50px_-28px_color-mix(in_oklch,var(--shadow-ink),transparent_45%)]">
      {post.images[0] ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={post.images[0]}
          alt=""
          loading="lazy"
          className="aspect-[16/9] w-full object-cover"
        />
      ) : (
        <div aria-hidden className="h-2 livery-band" />
      )}
      <div className="grid content-start gap-2 p-5">
        <h2 className="font-sans text-xl leading-snug font-bold tracking-normal text-balance">
          {/* The whole card is the link (the ::after covers it); the tag
              links sit above it. */}
          <Link
            href={`/blog/${post._id}`}
            className="outline-none after:absolute after:inset-0 after:content-['']"
          >
            {post.title}
          </Link>
        </h2>
        <p className="line-clamp-3 text-pretty text-muted-foreground">
          {post.excerpt}
        </p>
        {post.tags.length > 0 && (
          <ul className="relative z-10 mt-1 flex flex-wrap gap-1.5">
            {post.tags.map((tag) => (
              <li key={tag}>
                <Link
                  href={`/blog?tag=${encodeURIComponent(tag)}`}
                  className="inline-flex rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold text-secondary-foreground transition-colors duration-150 hover:bg-primary hover:text-primary-foreground"
                >
                  #{tag}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
      <footer className="flex items-center gap-2.5 border-t border-dashed px-5 py-3.5 text-sm font-semibold">
        <span
          aria-hidden
          className="grid size-8 shrink-0 place-items-center rounded-full bg-accent text-xs font-bold text-accent-foreground"
        >
          {initials(post.author.name)}
        </span>
        <span className="min-w-0">
          <span className="block truncate">{post.author.name}</span>
          <span className="block font-mono text-xs font-medium text-muted-foreground">
            {postDate(post.publishedAt)}
          </span>
        </span>
        <span className="ml-auto flex shrink-0 gap-3 font-mono text-[13px] font-medium text-muted-foreground tabular-nums">
          <span className="inline-flex items-center gap-1">
            <Heart className="size-3.5" aria-hidden />
            <span className="sr-only">Likes</span>
            {post.likeCount}
          </span>
          <span className="inline-flex items-center gap-1">
            <MessageCircle className="size-3.5" aria-hidden />
            <span className="sr-only">Comments</span>
            {post.commentCount}
          </span>
        </span>
      </footer>
    </article>
  );
}
