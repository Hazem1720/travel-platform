"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, TriangleAlert } from "lucide-react";
import { toast } from "sonner";

import { FormField } from "@/components/common/form-field";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ApiError, api, errorMessage, unwrap } from "@/lib/api/client";
import type { FieldErrors } from "@/lib/api/errors";
import { PASSWORD_REGEX, PASSWORD_RULE } from "@/lib/auth/password";

/**
 * ACC-07: choose a new password with the token from the emailed link. The
 * link works once and for 30 minutes; a used, replaced or expired one gets
 * a way to ask for a new one. On success every session is signed out by the
 * backend, so the user logs in again with the new password.
 */
export function ResetPasswordForm({ token }: { token: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [linkError, setLinkError] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const newPassword = String(form.get("newPassword") ?? "");
    const confirmPassword = String(form.get("confirmPassword") ?? "");

    const local: FieldErrors = {};
    if (!newPassword) local.newPassword = ["Enter a new password"];
    else if (!PASSWORD_REGEX.test(newPassword)) {
      local.newPassword = [`Use ${PASSWORD_RULE.toLowerCase()}`];
    }
    if (confirmPassword !== newPassword) {
      local.confirmPassword = ["The passwords do not match"];
    }
    if (Object.keys(local).length) {
      setFieldErrors(local);
      return;
    }

    setPending(true);
    setFieldErrors({});
    setLinkError(null);
    try {
      await unwrap(
        api.POST("/api/auth/reset-password", {
          body: { token, newPassword },
        }),
      );
      router.replace("/login?reset=1");
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.fieldErrors).length) {
        const { token: tokenErrors, ...fields } = err.fieldErrors;
        if (tokenErrors) setLinkError("This password reset link is not valid");
        setFieldErrors(fields);
      } else if (err instanceof ApiError && err.status === 400) {
        setLinkError(err.message);
      } else {
        toast.error(errorMessage(err));
      }
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-5">
      {linkError && (
        <Alert variant="destructive">
          <TriangleAlert />
          <AlertTitle>{linkError}</AlertTitle>
          <AlertDescription>
            <p>
              A link works once, for 30 minutes, and a newer request replaces
              it.{" "}
              <Link
                href="/forgot-password"
                className="font-medium text-primary underline underline-offset-4"
              >
                Request a new link
              </Link>
            </p>
          </AlertDescription>
        </Alert>
      )}
      <FormField
        label="New password"
        htmlFor="newPassword"
        errors={fieldErrors.newPassword}
        hint={PASSWORD_RULE}
      >
        <Input
          id="newPassword"
          name="newPassword"
          type="password"
          autoComplete="new-password"
          required
          autoFocus
          aria-invalid={!!fieldErrors.newPassword}
          aria-describedby={
            fieldErrors.newPassword ? "newPassword-error" : undefined
          }
        />
      </FormField>
      <FormField
        label="Confirm new password"
        htmlFor="confirmPassword"
        errors={fieldErrors.confirmPassword}
      >
        <Input
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          required
          aria-invalid={!!fieldErrors.confirmPassword}
          aria-describedby={
            fieldErrors.confirmPassword ? "confirmPassword-error" : undefined
          }
        />
      </FormField>
      <Button type="submit" size="lg" disabled={pending}>
        {pending && <Loader2 className="animate-spin" />}
        Set new password
      </Button>
    </form>
  );
}
