"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Loader2, Pencil, Trash2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { useSession } from "@/components/providers/session-provider";
import { ReportButton } from "@/components/reports/report-button";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { api, errorMessage, unwrap } from "@/lib/api/client";
import {
  MAX_COMMENT_LENGTH,
  postDate,
  type Comment,
  type CommentPage,
} from "@/lib/blog";
import { initials } from "@/lib/itineraries/public";

/**
 * BLG-05 / BLG-07: the comments, oldest first, with a box to add one and
 * edit or delete my own. The page around it is cached (ISR), so the list
 * is fetched fresh once it mounts; the cached first page shows meanwhile.
 */
export function Comments({
  postId,
  initial,
}: {
  postId: string;
  initial: CommentPage;
}) {
  const { user } = useSession();
  const pathname = usePathname();
  const [list, setList] = useState<Comment[]>(initial.data);
  const [total, setTotal] = useState(initial.meta.total);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(initial.meta.totalPages);
  const [draft, setDraft] = useState("");
  const [posting, setPosting] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);

  async function load(p: number) {
    const res = await unwrap(
      api.GET("/api/posts/{id}/comments", {
        params: { path: { id: postId }, query: { page: p, limit: 10 } },
      }),
    );
    return res as unknown as CommentPage;
  }

  useEffect(() => {
    load(1)
      .then((fresh) => {
        setList(fresh.data);
        setTotal(fresh.meta.total);
        setPages(fresh.meta.totalPages);
      })
      .catch(() => {});
    // Once per post.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [postId]);

  async function more() {
    setLoadingMore(true);
    try {
      const next = await load(page + 1);
      setList((now) => [...now, ...next.data]);
      setPage(page + 1);
      setPages(next.meta.totalPages);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setLoadingMore(false);
    }
  }

  async function post(e: React.FormEvent) {
    e.preventDefault();
    setPosting(true);
    try {
      const created = await unwrap(
        api.POST("/api/posts/{id}/comments", {
          params: { path: { id: postId } },
          body: { body: draft.trim() },
        }),
      );
      // POST answers with the stored comment (authorId, no author object),
      // unlike the list; the author is the logged-in user.
      const mine = {
        ...(created as unknown as Comment),
        author: { id: user?.id ?? "", name: user?.name ?? "" },
      } as Comment;
      setList((now) => [...now, mine]);
      setTotal((t) => t + 1);
      setDraft("");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setPosting(false);
    }
  }

  return (
    <section aria-labelledby="comments-title" className="space-y-5">
      <h2
        id="comments-title"
        className="text-[clamp(1.5rem,2.6vw,2rem)] font-extrabold"
      >
        Comments{" "}
        <span className="font-mono text-lg font-semibold text-muted-foreground tabular-nums">
          {total}
        </span>
      </h2>

      {list.length > 0 ? (
        <ol className="divide-y divide-dashed rounded-[20px] border bg-card text-card-foreground">
          <AnimatePresence initial={false}>
            {list.map((c) => {
              const mine = !!user && c.author.id === user.id;
              return (
                <motion.li
                  key={c._id}
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden"
                >
                  <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 px-5 py-4">
                    <span
                      aria-hidden
                      className="grid size-9 place-items-center rounded-full bg-secondary text-xs font-bold text-secondary-foreground"
                    >
                      {initials(c.author.name)}
                    </span>
                    <div className="min-w-0 space-y-1">
                      <p className="flex flex-wrap items-baseline gap-x-2 text-sm">
                        <span className="font-bold">{c.author.name}</span>
                        <time
                          dateTime={c.createdAt}
                          className="font-mono text-xs text-muted-foreground"
                        >
                          {postDate(c.createdAt)}
                          {c.updatedAt !== c.createdAt && " · edited"}
                        </time>
                        {c.hidden && (
                          <span className="text-xs font-semibold text-destructive">
                            Hidden by a moderator
                          </span>
                        )}
                      </p>
                      {editing === c._id ? (
                        <EditComment
                          comment={c}
                          onDone={(updated) => {
                            if (updated) {
                              setList((now) =>
                                now.map((x) =>
                                  x._id === updated._id ? updated : x,
                                ),
                              );
                            }
                            setEditing(null);
                          }}
                        />
                      ) : (
                        <p className="text-pretty whitespace-pre-line">
                          {c.body}
                        </p>
                      )}
                      <div className="-ml-2 flex flex-wrap gap-1 pt-1">
                        {mine && editing !== c._id && (
                          <>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setEditing(c._id)}
                            >
                              <Pencil /> Edit
                            </Button>
                            <ConfirmDialog
                              title="Delete your comment?"
                              confirmLabel="Delete comment"
                              onConfirm={async () => {
                                try {
                                  await unwrap(
                                    api.DELETE("/api/comments/{id}", {
                                      params: { path: { id: c._id } },
                                    }),
                                  );
                                  setList((now) =>
                                    now.filter((x) => x._id !== c._id),
                                  );
                                  setTotal((t) => t - 1);
                                } catch (err) {
                                  toast.error(errorMessage(err));
                                }
                              }}
                            >
                              <Button
                                variant="ghost"
                                size="sm"
                                className="text-destructive"
                              >
                                <Trash2 /> Delete
                              </Button>
                            </ConfirmDialog>
                          </>
                        )}
                        {!mine && user && (
                          <ReportButton targetType="comment" targetId={c._id} />
                        )}
                      </div>
                    </div>
                  </div>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ol>
      ) : (
        <p className="text-muted-foreground">
          No comments yet. Say what you thought.
        </p>
      )}

      {page < pages && (
        <Button variant="outline" onClick={more} disabled={loadingMore}>
          {loadingMore && <Loader2 className="animate-spin" />}
          Show more comments
        </Button>
      )}

      {user === null ? (
        <Button variant="outline" asChild>
          <Link href={`/login?next=${encodeURIComponent(pathname)}`}>
            Log in to comment
          </Link>
        </Button>
      ) : (
        <form onSubmit={post} className="grid gap-2">
          <label htmlFor="new-comment" className="text-sm font-medium">
            Add a comment
          </label>
          <Textarea
            id="new-comment"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            maxLength={MAX_COMMENT_LENGTH}
            placeholder="What did you think?"
            disabled={!user}
          />
          <div className="flex items-center justify-between gap-3">
            <span className="font-mono text-xs text-muted-foreground tabular-nums">
              {draft.length}/{MAX_COMMENT_LENGTH}
            </span>
            <Button
              type="submit"
              disabled={!user || posting || !draft.trim()}
              className="font-bold"
            >
              {posting && <Loader2 className="animate-spin" />}
              Post comment
            </Button>
          </div>
        </form>
      )}
    </section>
  );
}

function EditComment({
  comment,
  onDone,
}: {
  comment: Comment;
  onDone: (updated: Comment | null) => void;
}) {
  const [text, setText] = useState(comment.body);
  const [saving, setSaving] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await unwrap(
        api.PATCH("/api/comments/{id}", {
          params: { path: { id: comment._id } },
          body: { body: text.trim() },
        }),
      );
      onDone({ ...comment, ...(updated as unknown as Partial<Comment>) });
    } catch (err) {
      toast.error(errorMessage(err));
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className="grid gap-2">
      <Textarea
        aria-label="Edit your comment"
        value={text}
        onChange={(e) => setText(e.target.value)}
        maxLength={MAX_COMMENT_LENGTH}
        autoFocus
      />
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={saving || !text.trim()}>
          Save
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={() => onDone(null)}
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}
