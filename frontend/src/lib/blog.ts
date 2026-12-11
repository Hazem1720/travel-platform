// Shapes of the blog endpoints (BLG-02 to BLG-09). Swagger documents them
// with examples only, so these follow backend/src/blog and src/comments.

export type PostSummary = {
  _id: string;
  title: string;
  excerpt: string;
  tags: string[];
  images: string[];
  author: { id: string; name: string };
  publishedAt: string;
  likeCount: number;
  commentCount: number;
};

export type PostPage = {
  data: PostSummary[];
  meta: { page: number; limit: number; total: number; totalPages: number };
  message?: string;
};

export type Comment = {
  _id: string;
  postId: string;
  body: string;
  author: { id: string | null; name: string };
  createdAt: string;
  updatedAt: string;
  hidden?: boolean;
};

export type CommentPage = {
  data: Comment[];
  meta: { page: number; limit: number; total: number; totalPages: number };
};

export type Post = {
  _id: string;
  title: string;
  body: string;
  tags: string[];
  images: string[];
  status: "Draft" | "Published";
  publishedAt: string | null;
  createdAt: string;
  likeCount: number;
  commentCount: number;
  author: { id: string; name: string };
  comments: CommentPage;
  itinerary: {
    id: string;
    title: string;
    countries: string[];
    startDate: string;
    dayCount: number;
  } | null;
};

/** BLG-05: a comment is 1 to 500 characters. */
export const MAX_COMMENT_LENGTH = 500;

/**
 * "18 Nov 2026": when something was posted, reviewed, reported or joined.
 * Travel dates carry the weekday instead (localDate, GEN-17).
 */
export function postDate(iso: string | null): string {
  if (!iso) return "";
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(iso));
}

/** The body as paragraphs, split on blank lines. */
export function paragraphs(body: string): string[] {
  return body
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}
