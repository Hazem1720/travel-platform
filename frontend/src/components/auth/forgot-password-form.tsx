"use client";

import Link from "next/link";
import { useState } from "react";
import { Loader2, MailCheck } from "lucide-react";
import { toast } from "sonner";

import { FormField } from "@/components/common/form-field";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ApiError, api, errorMessage, unwrap } from "@/lib/api/client";
import type { FieldErrors } from "@/lib/api/errors";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * ACC-07: ask for a password reset link. The backend answers the same
 * whether or not the email has an account, so the page does too. Same
 * pattern as login-form.tsx: messages under the input (GEN-02), a spinner
 * on the button while sending (GEN-16).
 */
export function ForgotPasswordForm() {
  const [pending, setPending] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [sentTo, setSentTo] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email") ?? "")
      .trim()
      .toLowerCase();
    if (!EMAIL.test(email)) {
      setFieldErrors({
        email: [
          email
            ? "Enter an email like name@example.com"
            : "Enter the email you log in with",
        ],
      });
      return;
    }

    setPending(true);
    setFieldErrors({});
    try {
      await unwrap(api.POST("/api/auth/forgot-password", { body: { email } }));
      setSentTo(email);
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.fieldErrors).length) {
        setFieldErrors(err.fieldErrors);
      } else {
        toast.error(errorMessage(err));
      }
    } finally {
      setPending(false);
    }
  }

  if (sentTo) {
    return (
      <div className="grid gap-5">
        <Alert variant="success">
          <MailCheck />
          <AlertTitle>Check your email</AlertTitle>
          <AlertDescription>
            If {sentTo} has a Wayfare account, a link to choose a new password
            is on its way. It works once, for 30 minutes.
          </AlertDescription>
        </Alert>
        <p className="text-sm text-muted-foreground">
          Nothing after a few minutes? Check your spam folder, or{" "}
          <button
            type="button"
            onClick={() => setSentTo(null)}
            className="cursor-pointer font-medium text-primary hover:underline"
          >
            try another email
          </button>
          .
        </p>
        <Button asChild size="lg" variant="outline">
          <Link href="/login">Back to log in</Link>
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-5">
      <FormField label="Email" htmlFor="email" errors={fieldErrors.email}>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          autoFocus
          aria-invalid={!!fieldErrors.email}
          aria-describedby={fieldErrors.email ? "email-error" : undefined}
        />
      </FormField>
      <Button type="submit" size="lg" disabled={pending}>
        {pending && <Loader2 className="animate-spin" />}
        Send reset link
      </Button>
    </form>
  );
}
