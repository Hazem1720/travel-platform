import type { Metadata } from "next";

import { AuthCard } from "@/components/auth/auth-card";

export const metadata: Metadata = { title: "Reset password" };

// The backend's reset email links to FRONTEND_URL/reset-password?token=...
// TODO(ACC-07): form that calls POST /api/auth/reset-password with the token.
export default function ResetPasswordPage() {
  return (
    <AuthCard
      title="Choose a new password"
      description="Not built yet (ACC-07): POST /api/auth/reset-password."
    >
      <></>
    </AuthCard>
  );
}
