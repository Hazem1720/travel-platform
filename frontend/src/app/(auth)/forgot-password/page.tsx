import type { Metadata } from "next";

import { AuthCard } from "@/components/auth/auth-card";

export const metadata: Metadata = { title: "Forgot password" };

// TODO(ACC-07): form that calls POST /api/auth/forgot-password.
export default function ForgotPasswordPage() {
  return (
    <AuthCard
      title="Forgot your password?"
      description="Not built yet (ACC-07): POST /api/auth/forgot-password."
    >
      <></>
    </AuthCard>
  );
}
