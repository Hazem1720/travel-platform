import type { Metadata } from "next";
import Link from "next/link";
import { TriangleAlert } from "lucide-react";

import { AuthCard } from "@/components/auth/auth-card";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Reset password" };

// The backend's reset email links to FRONTEND_URL/reset-password?token=...,
// a 64-character hex token (backend/src/auth/dto/password-reset.dto.ts).
const TOKEN = /^[0-9a-f]{64}$/i;

/** ACC-07: choose a new password from the emailed link. Dynamic: reads ?token=. */
export default async function ResetPasswordPage({
  searchParams,
}: PageProps<"/reset-password">) {
  const params = await searchParams;
  const token = typeof params.token === "string" ? params.token.trim() : "";
  const valid = TOKEN.test(token);

  return (
    <AuthCard
      title="Choose a new password"
      description={
        valid
          ? "After this, you are logged out everywhere and log in with the new password."
          : undefined
      }
      footer={
        <span>
          Remembered it?{" "}
          <Link
            href="/login"
            className="font-medium text-primary hover:underline"
          >
            Log in
          </Link>
        </span>
      }
    >
      {valid ? (
        <ResetPasswordForm token={token} />
      ) : (
        <div className="grid gap-5">
          <Alert variant="destructive">
            <TriangleAlert />
            <AlertTitle>This link is not complete</AlertTitle>
            <AlertDescription>
              Open the link from the email again, or copy the whole address into
              your browser. If it still does not work, ask for a new one.
            </AlertDescription>
          </Alert>
          <Button asChild size="lg">
            <Link href="/forgot-password">Request a new link</Link>
          </Button>
        </div>
      )}
    </AuthCard>
  );
}
