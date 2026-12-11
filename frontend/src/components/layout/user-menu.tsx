"use client";

import Link from "next/link";
import { LogOut, UserRound } from "lucide-react";

import {
  NOTIFIED_ROLES,
  useUnreadCount,
} from "@/components/notifications/unread-count";
import { useSession } from "@/components/providers/session-provider";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { ROLE_LABELS } from "@/lib/auth/roles";
import { cn } from "@/lib/utils";

import type { Role } from "@/lib/api/types";

import { ACCOUNT_LINKS, type NavLink } from "./nav-links";

/** The account links for a role. Moderators get notifications too (their airline or hotel suspended). */
function accountLinks(role: Role): NavLink[] {
  if (role === "user") return ACCOUNT_LINKS;
  return NOTIFIED_ROLES.includes(role)
    ? [
        { href: "/notifications", label: "Notifications" },
        { href: "/account", label: "Profile" },
      ]
    : [{ href: "/account", label: "Profile" }];
}

export function UserMenu() {
  const { user, status, logout } = useSession();
  const unread = useUnreadCount();

  // Holds the place of the Log in / Sign up pair. The header is chrome-scope,
  // which does not remap `muted`, so the placeholder takes its translucent
  // `secondary` instead of flashing paper grey on teal.
  if (status === "loading")
    return <Skeleton className="h-10 w-40 rounded-xl bg-secondary" />;

  if (!user) {
    return (
      <div className="flex items-center gap-2">
        <Button variant="plain" asChild>
          <Link href="/login">Log in</Link>
        </Button>
        <Button asChild>
          <Link href="/register">Sign up</Link>
        </Button>
      </div>
    );
  }

  const links = accountLinks(user.role);
  const unreadCount = unread ?? 0;
  const hasUnread = unreadCount > 0;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" className="gap-2">
          <UserRound />
          <span className="max-w-32 truncate">{user.name}</span>
          {hasUnread && (
            <>
              <UnreadBadge count={unreadCount} />
              <span className="sr-only">
                , {unreadCount} unread notifications
              </span>
            </>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>
          <div className="truncate">{user.name}</div>
          <div className="text-xs font-normal text-muted-foreground">
            {ROLE_LABELS[user.role]}
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {links.map((link) => (
          <DropdownMenuItem key={link.href} asChild>
            <Link href={link.href}>
              {link.label}
              {link.href === "/notifications" && hasUnread && (
                <>
                  <UnreadBadge count={unreadCount} className="ml-auto" />
                  <span className="sr-only">, {unreadCount} unread</span>
                </>
              )}
            </Link>
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onSelect={() => void logout()}>
          <LogOut />
          Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** GEN-01: the unread count, a mono figure on an accent pill. */
export function UnreadBadge({
  count,
  className,
}: {
  count: number;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1.5 font-mono text-[11px] leading-none font-bold text-accent-foreground tabular-nums",
        className,
      )}
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}

/**
 * F23: on phones the account links are listed straight in the ☰ panel, one
 * tap away, instead of behind a second dropdown (3 taps before).
 */
export function MobileAccountLinks({
  isActive,
  onNavigate,
}: {
  isActive: (href: string) => boolean;
  onNavigate: () => void;
}) {
  const { user, status, logout } = useSession();
  const unread = useUnreadCount() ?? 0;

  if (status === "loading") return <Skeleton className="h-11 rounded-md" />;

  if (!user) {
    return (
      <div className="grid grid-cols-2 gap-2">
        <Button variant="outline" size="lg" asChild>
          <Link href="/login" onClick={onNavigate}>
            Log in
          </Link>
        </Button>
        <Button size="lg" asChild>
          <Link href="/register" onClick={onNavigate}>
            Sign up
          </Link>
        </Button>
      </div>
    );
  }

  const row =
    "flex min-h-11 items-center gap-3 rounded-md px-3 text-sm font-medium";

  return (
    <div className="grid gap-1">
      <p className="flex items-center gap-2 px-3 pb-1 text-xs text-muted-foreground">
        <UserRound className="size-3.5" aria-hidden />
        <span className="truncate font-semibold text-foreground">
          {user.name}
        </span>
        · {ROLE_LABELS[user.role]}
      </p>
      {accountLinks(user.role).map((link) => (
        <Link
          key={link.href}
          href={link.href}
          onClick={onNavigate}
          aria-current={isActive(link.href) ? "page" : undefined}
          className={cn(
            row,
            isActive(link.href)
              ? "bg-secondary text-secondary-foreground"
              : "text-muted-foreground",
          )}
        >
          {link.label}
          {link.href === "/notifications" && unread > 0 && (
            <>
              <UnreadBadge count={unread} className="ml-auto" />
              <span className="sr-only">, {unread} unread</span>
            </>
          )}
        </Link>
      ))}
      <button
        type="button"
        onClick={() => {
          onNavigate();
          void logout();
        }}
        className={cn(row, "cursor-pointer text-muted-foreground")}
      >
        <LogOut className="size-4" aria-hidden />
        Log out
      </button>
    </div>
  );
}
