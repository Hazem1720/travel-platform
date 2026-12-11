"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Menu, X } from "lucide-react";

import {
  useUnreadCount,
  useUnreadCountSync,
} from "@/components/notifications/unread-count";
import { useSession } from "@/components/providers/session-provider";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { Logo } from "./logo";
import { mainNav } from "./nav-links";
import { ThemeToggle } from "./theme-toggle";
import { MobileAccountLinks, UserMenu } from "./user-menu";

export function SiteHeader() {
  const pathname = usePathname();
  const { user } = useSession();
  const [open, setOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const links = mainNav(user?.role ?? null);
  // GEN-01: one unread-count request per page view, shared by the user menu.
  useUnreadCountSync();
  const unread = useUnreadCount();

  // GEN-15: Escape closes the phone menu and hands focus back to its button,
  // the way a disclosure is expected to work from the keyboard.
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      menuButton.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const isActive = (href: string) =>
    pathname === href ||
    (pathname.startsWith(`${href}/`) &&
      links.every((l) => l.href !== pathname));

  return (
    <header className="sticky top-0 z-40 chrome-scope">
      <div className="container-page flex h-16 items-center gap-6">
        <Logo />
        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={isActive(link.href) ? "page" : undefined}
              className={cn(
                "relative rounded-md px-3 py-2 text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground",
                isActive(link.href) && "text-foreground",
              )}
            >
              {link.label}
              {isActive(link.href) && (
                <motion.span
                  layoutId="nav-underline"
                  className="absolute inset-x-3 -bottom-[13px] h-[3px] rounded-full bg-accent"
                />
              )}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <ThemeToggle />
          <div className="hidden md:block">
            <UserMenu />
          </div>
          <Button
            ref={menuButton}
            variant="plain"
            size="icon"
            className="relative md:hidden"
            aria-label={
              open
                ? "Close menu"
                : unread
                  ? `Open menu, ${unread} unread notifications`
                  : "Open menu"
            }
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen((o) => !o)}
          >
            {open ? <X /> : <Menu />}
            {/* On phones the user menu sits inside this menu, so the dot says something is waiting. */}
            {!open && !!unread && (
              <span
                aria-hidden
                className="absolute top-1.5 right-1.5 size-2.5 rounded-full bg-accent ring-2 ring-background"
              />
            )}
          </Button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.nav
            id="mobile-menu"
            aria-label="Mobile"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-t md:hidden"
          >
            <div className="container-page flex flex-col gap-1 py-3">
              {links.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setOpen(false)}
                  aria-current={isActive(link.href) ? "page" : undefined}
                  className={cn(
                    // 44px rows: the usual smallest comfortable tap target.
                    "flex min-h-11 items-center rounded-md px-3 text-sm font-medium",
                    isActive(link.href)
                      ? "bg-secondary text-secondary-foreground"
                      : "text-muted-foreground",
                  )}
                >
                  {link.label}
                </Link>
              ))}
              <div className="mt-2 border-t border-dashed pt-3">
                <MobileAccountLinks
                  isActive={isActive}
                  onNavigate={() => setOpen(false)}
                />
              </div>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
