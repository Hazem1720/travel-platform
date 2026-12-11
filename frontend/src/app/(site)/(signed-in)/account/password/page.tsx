import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { ChangePasswordForm } from "@/components/account/change-password-form";
import { PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth/session";

// Rendering: Dynamic SSR (session). Also where a temporary password must be changed.
// The form itself is a Client Component (it posts with the typed api client).
export const metadata: Metadata = { title: "Change password" };

// ACC-08 (change your password) and ACC-07a (an account whose password an
// admin reset is sent here by requireUser() until it sets a new one).
export default async function ChangePasswordPage() {
  // Already checked by the (signed-in) layout; cached, so no second request.
  const user = await requireUser();

  return (
    <>
      {/* No way out while an admin-reset password must be replaced (ACC-07a). */}
      {!user.mustChangePassword && (
        <Button variant="ghost" size="sm" asChild className="-ml-2 mb-4">
          <Link href="/account">
            <ArrowLeft /> Account
          </Link>
        </Button>
      )}
      <PageHeader
        title="Change password"
        description="Enter your current password, then choose a new one."
      />
      {/* A paper ticket with a livery cap, like the login and sign-up cards. */}
      <div className="relative max-w-lg overflow-hidden rounded-[22px] border bg-card text-card-foreground shadow-[0_30px_50px_-34px_color-mix(in_oklch,var(--shadow-ink),transparent_35%)]">
        <div aria-hidden className="h-2.5 livery-band" />
        <div className="px-6 py-7 sm:px-8">
          <ChangePasswordForm mustChangePassword={user.mustChangePassword} />
        </div>
      </div>
    </>
  );
}
