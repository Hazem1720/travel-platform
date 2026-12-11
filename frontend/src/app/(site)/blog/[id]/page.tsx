import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { StoryArticle } from "@/components/blog/story-article";
import { publicApi } from "@/lib/api/server";
import { type Post } from "@/lib/blog";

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
  return { title: post?.title ?? "Story" };
}

/**
 * BLG-02: one published story, cached for everyone. A draft or a hidden
 * story is not public: its author (and an admin) opens /blog/[id]/private.
 */
export default async function BlogPostPage({
  params,
}: PageProps<"/blog/[id]">) {
  const { id } = await params;
  const post = await loadPost(id);
  if (!post) notFound();

  return <StoryArticle post={post} />;
}
