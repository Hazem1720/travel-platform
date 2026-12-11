import type { Metadata } from "next";
import Link from "next/link";
import { KeyRound } from "lucide-react";

import {
  DeactivateAccount,
  ProfileEditor,
} from "@/components/account/profile-editor";
import { PageHeader } from "@/components/common/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ROLE_LABELS } from "@/lib/auth/roles";
import { requireUser } from "@/lib/auth/session";

// Rendering: Dynamic SSR (session). Reference for a protected server page:
// the user comes from GET /api/auth/me on the server with the visitor's
// cookie. Editing (ACC-09) and deactivation (ACC-12) are Client Components.
export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage() {
  const user = await requireUser();

  const rows: [string, React.ReactNode][] = [
    ["Name", user.name],
    ["Email", user.email],
    ["Phone", user.phone || "Not set"],
    // F27: older accounts have no stored currency; the backend treats them as USD.
    ["Preferred currency", user.preferredCurrency || "USD"],
    [
      "Email verified",
      user.emailVerified ? (
        <Badge variant="success">Verified</Badge>
      ) : (
        <Badge variant="warning">Not verified</Badge>
      ),
    ],
  ];

  const initials = user.name
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <>
      <PageHeader
        title="Profile"
        description="Your account details."
        // Same width as the cards below, so the button lines up with them.
        className="max-w-3xl"
        actions={
          // ACC-08: the way in to changing your password.
          <Button asChild variant="outline">
            <Link href="/account/password">
              <KeyRound />
              Change password
            </Link>
          </Button>
        }
      />
      <div className="grid max-w-3xl gap-6">
        {/* A frequent-flyer style member card. */}
        <div className="relative overflow-hidden rounded-[22px] bg-chrome text-chrome-foreground shadow-[0_24px_40px_-30px_color-mix(in_oklch,var(--shadow-ink),transparent_30%)]">
          <div className="flex flex-wrap items-center gap-5 px-6 pt-6 pb-7 sm:px-8">
            <span
              aria-hidden
              className="grid size-16 place-items-center rounded-2xl bg-accent font-heading text-xl font-extrabold text-accent-foreground"
            >
              {initials}
            </span>
            <div className="min-w-0">
              <p className="font-mono text-[11px] font-semibold tracking-[0.12em] uppercase opacity-75">
                Wayfare member
              </p>
              <p className="truncate font-heading text-[clamp(1.4rem,3vw,2rem)] leading-tight font-extrabold">
                {user.name}
              </p>
              <p className="truncate text-sm font-semibold opacity-80">
                {user.email}
              </p>
            </div>
            <span className="rounded-full border border-chrome-foreground/45 px-3 py-1 text-sm font-bold sm:ml-auto">
              {ROLE_LABELS[user.role]}
            </span>
          </div>
          <div aria-hidden className="h-2.5 livery-band" />
        </div>

        <dl className="divide-y divide-dashed rounded-[20px] border bg-card px-6 text-card-foreground sm:px-8">
          {rows.map(([label, value]) => (
            <div
              key={label}
              className="grid gap-1 py-4 sm:grid-cols-[12rem_1fr] sm:items-center sm:gap-4"
            >
              <dt className="font-mono text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                {label}
              </dt>
              <dd className="font-semibold">{value}</dd>
            </div>
          ))}
        </dl>

        <ProfileEditor
          user={{
            name: user.name,
            phone: user.phone,
            preferredCurrency: user.preferredCurrency || "USD",
          }}
        />

        {/* ACC-12 is for travellers; staff accounts are managed by an admin. */}
        {user.role === "user" && <DeactivateAccount />}
      </div>
    </>
  );
}
