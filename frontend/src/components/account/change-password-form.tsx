"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { KeyRound, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { FormField } from "@/components/common/form-field";
import { PasswordInput } from "@/components/common/password-input";
import { useSession } from "@/components/providers/session-provider";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ApiError, api, errorMessage, unwrap } from "@/lib/api/client";
import type { FieldErrors } from "@/lib/api/errors";
import { homeFor } from "@/lib/auth/roles";
import { PASSWORD_RULE } from "@/lib/auth/password";

// The backend answers these two 400s without a field; they belong under one.
const FIELD_OF_MESSAGE: [RegExp, keyof Fields][] = [
  [/current password/i, "currentPassword"],
  [/must be different/i, "newPassword"],
];

type Fields = {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
};

/**
 * ACC-08: a logged-in user changes their password with the current one and a
 * new one that meets the rules. ACC-07a: an account whose password an admin
 * reset is sent here after login (lib/auth/session.ts) and must set a new one
 * before it can use anything else. Same pattern as login-form.tsx: messages
 * under each input (GEN-02), a spinner on the button while sending (GEN-16).
 */
export function ChangePasswordForm({
  mustChangePassword: mustChangeOnServer,
}: {
  /** From the server render, so the notice shows without a flicker. */
  mustChangePassword: boolean;
}) {
  const router = useRouter();
  const { user, reload } = useSession();
  const [pending, setPending] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  // F8: like the booking forms, a summary at the top takes focus after a
  // failed submit, and each message stays under its field.
  const errorBox = useRef<HTMLDivElement>(null);
  const showErrors = (errors: FieldErrors) => {
    setFieldErrors(errors);
    requestAnimationFrame(() => errorBox.current?.focus());
  };

  const mustChangePassword = user?.mustChangePassword ?? mustChangeOnServer;

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const values: Fields = {
      currentPassword: String(form.get("currentPassword") ?? ""),
      newPassword: String(form.get("newPassword") ?? ""),
      confirmPassword: String(form.get("confirmPassword") ?? ""),
    };

    // Checked here only: the backend never sees the confirmation.
    const local: FieldErrors = {};
    if (!values.currentPassword) {
      local.currentPassword = ["Enter your current password"];
    }
    if (!values.newPassword) local.newPassword = ["Enter a new password"];
    if (values.confirmPassword !== values.newPassword) {
      local.confirmPassword = ["The passwords do not match"];
    }
    if (Object.keys(local).length) {
      showErrors(local);
      return;
    }

    setPending(true);
    setFieldErrors({});
    try {
      await unwrap(
        api.PATCH("/api/auth/change-password", {
          body: {
            currentPassword: values.currentPassword,
            newPassword: values.newPassword,
          },
        }),
      );
      toast.success("Password changed");
      // The backend started a fresh session and cleared mustChangePassword.
      const me = await reload();
      router.replace(homeFor((me ?? user)?.role ?? "user"));
      router.refresh();
    } catch (err) {
      if (err instanceof ApiError) {
        const fields = err.fieldErrors;
        const match = FIELD_OF_MESSAGE.find(([pattern]) =>
          pattern.test(err.message),
        );
        if (Object.keys(fields).length) {
          showErrors(fields);
        } else if (match) {
          showErrors({ [match[1]]: [err.message] });
        } else {
          toast.error(errorMessage(err));
        }
      } else {
        toast.error(errorMessage(err));
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-5">
      {Object.keys(fieldErrors).length > 0 && (
        <Alert
          ref={errorBox}
          tabIndex={-1}
          variant="destructive"
          className="outline-none"
        >
          <AlertTitle>Some details need fixing</AlertTitle>
          <AlertDescription>Check the fields marked below.</AlertDescription>
        </Alert>
      )}
      {mustChangePassword && (
        <Alert variant="warning">
          <KeyRound />
          <AlertTitle>Please choose a new password</AlertTitle>
          <AlertDescription>
            An administrator reset your password to a temporary one. Set a new
            password to continue using your account.
          </AlertDescription>
        </Alert>
      )}
      <FormField
        label="Current password"
        htmlFor="currentPassword"
        errors={fieldErrors.currentPassword}
        hint={
          mustChangePassword
            ? "The temporary password you logged in with."
            : undefined
        }
      >
        <PasswordInput
          id="currentPassword"
          name="currentPassword"
          autoComplete="current-password"
          required
          aria-invalid={!!fieldErrors.currentPassword}
          aria-describedby={
            fieldErrors.currentPassword ? "currentPassword-error" : undefined
          }
        />
      </FormField>
      <FormField
        label="New password"
        htmlFor="newPassword"
        errors={fieldErrors.newPassword}
        hint={PASSWORD_RULE}
      >
        <PasswordInput
          id="newPassword"
          name="newPassword"
          autoComplete="new-password"
          required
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
        <PasswordInput
          id="confirmPassword"
          name="confirmPassword"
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
        Change password
      </Button>
    </form>
  );
}
