"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Eye, Heart, MessageCircle, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { EmptyState } from "@/components/common/empty-state";
import { Reveal } from "@/components/itineraries/reveal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { api, errorMessage, unwrap } from "@/lib/api/client";
import { postDate } from "@/lib/blog";

import { StoryEditor, type EditablePost } from "./story-editor";

export type MyPost = EditablePost & {
  publishedAt: string | null;
  createdAt: string;
  likeCount: number;
  commentCount: number;
  hidden?: boolean;
};

/**
 * BLG-03 / BLG-04: my stories, drafts included, newest first. "New story"
 * and each row's Edit open the editor in place; Delete asks first.
 */
export function MyPosts({
  posts,
  trips,
}: {
  posts: MyPost[];
  trips: { id: string; title: string }[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState<string | null>(posts.length ? null : "new");

  async function remove(id: string) {
    try {
      await unwrap(api.DELETE("/api/posts/{id}", { params: { path: { id } } }));
      toast.success("Story deleted");
      router.refresh();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  return (
    <div className="space-y-5">
      {open !== "new" && (
        <Button onClick={() => setOpen("new")} className="font-bold">
          <Plus /> New story
        </Button>
      )}
      <Reveal open={open === "new"}>
        <StoryEditor trips={trips} onDone={() => setOpen(null)} />
      </Reveal>

      {posts.length === 0 && open !== "new" && (
        <EmptyState
          title="No stories yet"
          description="Write how a trip went: what you saw, ate and would do again."
        />
      )}

      <ul className="grid gap-3">
        {posts.map((p) => {
          const status = p.hidden
            ? {
                label: "Hidden by a moderator",
                variant: "destructive" as const,
              }
            : p.status === "Draft"
              ? { label: "Draft", variant: "warning" as const }
              : { label: "Published", variant: "success" as const };
          return (
            <li key={p._id} className="grid gap-3">
              <div className="flex flex-wrap items-center gap-4 rounded-[20px] border bg-card px-5 py-4 text-card-foreground sm:px-6">
                <div className="min-w-0 flex-1 space-y-1.5">
                  <p className="font-mono text-[12px] font-semibold tracking-[0.08em] text-muted-foreground uppercase">
                    {p.status === "Published"
                      ? `Published ${postDate(p.publishedAt)}`
                      : `Started ${postDate(p.createdAt)}`}
                  </p>
                  <p className="text-lg leading-tight font-bold text-balance">
                    {p.title}
                  </p>
                  <p className="flex gap-4 font-mono text-sm text-muted-foreground tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <Heart className="size-3.5" aria-hidden />
                      {p.likeCount}
                      <span className="sr-only">likes</span>
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MessageCircle className="size-3.5" aria-hidden />
                      {p.commentCount}
                      <span className="sr-only">comments</span>
                    </span>
                    {p.tags.length > 0 && (
                      <span className="truncate">
                        {p.tags.map((t) => `#${t}`).join(" ")}
                      </span>
                    )}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={status.variant}>{status.label}</Badge>
                  <Button variant="ghost" size="sm" asChild>
                    <Link
                      href={
                        p.hidden || p.status === "Draft"
                          ? `/blog/${p._id}/private`
                          : `/blog/${p._id}`
                      }
                    >
                      <Eye /> View
                    </Link>
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    aria-expanded={open === p._id}
                    onClick={() => setOpen(open === p._id ? null : p._id)}
                  >
                    <Pencil /> Edit
                  </Button>
                  <ConfirmDialog
                    title="Delete this story?"
                    description="Its photos, comments and likes go with it. This cannot be undone."
                    confirmLabel="Delete story"
                    onConfirm={() => remove(p._id)}
                  >
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Delete ${p.title}`}
                      className="text-destructive"
                    >
                      <Trash2 />
                    </Button>
                  </ConfirmDialog>
                </div>
              </div>
              <Reveal open={open === p._id}>
                <StoryEditor
                  post={p}
                  trips={trips}
                  onDone={() => setOpen(null)}
                />
              </Reveal>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
