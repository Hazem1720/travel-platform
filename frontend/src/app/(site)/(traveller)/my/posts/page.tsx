import type { Metadata } from "next";

import { MyPosts, type MyPost } from "@/components/blog/my-posts";
import { PageHeader } from "@/components/common/page-header";
import { Pagination } from "@/components/common/pagination";
import { serverApi } from "@/lib/api/server";
import { requireUser } from "@/lib/auth/session";

// Rendering: Dynamic SSR + Client Components (editor).
export const metadata: Metadata = { title: "My stories" };

/**
 * BLG-01, BLG-03, BLG-04, BLG-08, BLG-10, BLG-13: my stories with drafts,
 * and the editor to write, edit, publish or delete them. My public trips
 * are offered to attach.
 */
export default async function MyPostsPage({
  searchParams,
}: PageProps<"/my/posts">) {
  await requireUser(["user"]);
  const params = await searchParams;
  const page = Math.max(1, Number(params.page) || 1);
  const api = await serverApi();
  const [{ data: posts }, { data: trips }] = await Promise.all([
    api.GET("/api/posts/mine", { params: { query: { page, limit: 10 } } }),
    api.GET("/api/itineraries", {
      params: { query: { page: 1, limit: 10, sort: "updatedAt:desc" } },
    }),
  ]);
  const list = posts as unknown as {
    data: MyPost[];
    meta: { page: number; totalPages: number };
  } | null;
  const publicTrips = (trips?.data ?? [])
    .filter((t) => t.visibility === "Public")
    .map((t) => ({ id: t._id, title: t.title }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="My stories"
        description="Drafts stay private until you publish. Published stories appear in Travel stories and on your author page."
      />
      <MyPosts posts={list?.data ?? []} trips={publicTrips} />
      {list && (
        <Pagination
          page={list.meta.page}
          totalPages={list.meta.totalPages}
          href={(p) => `/my/posts${p > 1 ? `?page=${p}` : ""}`}
        />
      )}
    </div>
  );
}
