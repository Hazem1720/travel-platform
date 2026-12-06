import type { Metadata } from "next";

import { ChangePasswordForm } from "@/components/account/change-password-form";
import { PageHeader } from "@/components/common/page-header";
import { Card, CardContent } from "@/components/ui/card";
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
      <PageHeader
        title="Change password"
        description="Enter your current password, then choose a new one."
      />
      <Card className="max-w-lg">
        <CardContent>
          <ChangePasswordForm mustChangePassword={user.mustChangePassword} />
        </CardContent>
      </Card>
    </>
  );
}
