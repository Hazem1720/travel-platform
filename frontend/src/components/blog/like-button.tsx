"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Heart } from "lucide-react";
import { toast } from "sonner";

import { useSession } from "@/components/providers/session-provider";
import { Button } from "@/components/ui/button";
import { ApiError, api, errorMessage, unwrap } from "@/lib/api/client";
import { cn } from "@/lib/utils";

/**
 * BLG-06: like a story once, or take the like back, with the count. The
 * post page is cached (ISR), so the backend's answer is the truth: a 409 on
 * liking means this account already liked it, and the heart fills.
 */
export function LikeButton({
  postId,
  initialCount,
}: {
  postId: string;
  initialCount: number;
}) {
  const { user } = useSession();
  const pathname = usePathname();
  const [liked, setLiked] = useState(false);
  const [count, setCount] = useState(initialCount);
  const [pending, setPending] = useState(false);

  if (user === null) {
    return (
      <Button variant="outline" asChild>
        <Link href={`/login?next=${encodeURIComponent(pathname)}`}>
          <Heart /> {count} · Log in to like
        </Link>
      </Button>
    );
  }

  async function toggle() {
    setPending(true);
    try {
      const result = await unwrap(
        liked
          ? api.DELETE("/api/posts/{id}/like", {
              params: { path: { id: postId } },
            })
          : api.POST("/api/posts/{id}/like", {
              params: { path: { id: postId } },
            }),
      );
      const r = result as unknown as { liked: boolean; likeCount: number };
      setLiked(r.liked);
      setCount(r.likeCount);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409 && !liked) {
        setLiked(true);
      } else {
        toast.error(errorMessage(err));
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <Button
      variant="outline"
      onClick={toggle}
      disabled={pending || user === undefined}
      aria-pressed={liked}
      className={cn(
        "tabular-nums",
        liked && "border-primary bg-secondary text-foreground",
      )}
    >
      <Heart
        className={cn(
          "transition-[scale,color,fill] duration-150 ease-out motion-reduce:transition-none",
          liked ? "scale-110 fill-current text-primary" : "scale-100",
        )}
      />
      {count} {count === 1 ? "like" : "likes"}
    </Button>
  );
}
