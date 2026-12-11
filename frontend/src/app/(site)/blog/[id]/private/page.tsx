import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { StoryArticle } from "@/components/blog/story-article";
import { serverApi } from "@/lib/api/server";
import { requireUser } from "@/lib/auth/session";
import { type Post } from "@/lib/blog";

// Rendering: per request with the visitor's login, never cached. GEN-10:
// hidden content stays visible to its author and admins; BLG-03: an author
// sees their own drafts. The backend decides who may read the story (404 for
// everyone else); this page only shows what it returns.
export const dynamic = "force-dynamic";

async function loadPost(id: string) {
  const api = await serverApi();
  const { data, response } = await api.GET("/api/posts/{id}", {
    params: { path: { id } },
  });
  return response.ok && data
    ? (data as unknown as Post & { hidden?: boolean })
    : null;
}

export async function generateMetadata({
  params,
}: PageProps<"/blog/[id]/private">): Promise<Metadata> {
  const post = await loadPost((await params).id);
  return { title: post?.title ?? "Story", robots: { index: false } };
}

export default async function PrivateStoryPage({
  params,
}: PageProps<"/blog/[id]/private">) {
  await requireUser();
  const { id } = await params;
  const post = await loadPost(id);
  if (!post) notFound();

  return <StoryArticle post={post} />;
}
