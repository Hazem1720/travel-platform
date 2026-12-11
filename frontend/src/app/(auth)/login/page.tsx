import type { Metadata } from "next";
import Link from "next/link";

import { AuthCard } from "@/components/auth/auth-card";
import { LoginForm } from "@/components/auth/login-form";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { loginReason } from "@/lib/auth/login-reason";
import { safeNext } from "@/lib/auth/roles";

export const metadata: Metadata = { title: "Log in" };

// Dynamic: reads ?next=, ?registered= and ?reset= from the URL.
export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const params = await searchParams;
  const next = safeNext(typeof params.next === "string" ? params.next : null);
  const registered = params.registered === "1";
  const reset = params.reset === "1";

  return (
    <AuthCard
      title="Welcome back"
      description={loginReason(next)}
      footer={
        <span>
          New here?{" "}
          <Link
            href={
              next ? `/register?next=${encodeURIComponent(next)}` : "/register"
            }
            className="font-medium text-primary hover:underline"
          >
            Create an account
          </Link>
        </span>
      }
    >
      {registered && (
        <Alert variant="success" className="mb-5">
          <AlertDescription>
            Your account is ready. Log in to continue.
          </AlertDescription>
        </Alert>
      )}
      {reset && (
        <Alert variant="success" className="mb-5">
          <AlertDescription>
            Your password is changed. Log in with the new one.
          </AlertDescription>
        </Alert>
      )}
      <LoginForm next={next} />
    </AuthCard>
  );
}
