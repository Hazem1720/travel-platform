"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { FormField } from "@/components/common/form-field";
import { useSession } from "@/components/providers/session-provider";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ApiError, api, errorMessage, unwrap } from "@/lib/api/client";
import type { FieldErrors } from "@/lib/api/errors";
import { homeFor, safeNext } from "@/lib/auth/roles";

/**
 * ACC-04 / ACC-05 / ACC-10. Also the reference for every other form:
 * field messages from the backend under each input (GEN-02), one alert for
 * everything else, a disabled button with a spinner while sending (GEN-16).
 */
export function LoginForm({ next }: { next: string | null }) {
  const router = useRouter();
  const { setUser } = useSession();
  const [pending, setPending] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setFieldErrors({});
    setFormError(null);
    try {
      const user = await unwrap(
        api.POST("/api/auth/login", {
          body: {
            email: String(form.get("email")),
            password: String(form.get("password")),
          },
        }),
      );
      setUser(user);
      toast.success(`Welcome back, ${user.name}`);
      router.replace(
        user.mustChangePassword
          ? "/account/password"
          : (safeNext(next) ?? homeFor(user.role)),
      );
      router.refresh();
    } catch (err) {
      // 401 invalid credentials, 403 suspended, 423 locked: the backend's
      // message is already the one to show.
      if (err instanceof ApiError && Object.keys(err.fieldErrors).length) {
        setFieldErrors(err.fieldErrors);
      } else {
        setFormError(errorMessage(err));
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-5">
      {formError && (
        <Alert variant="destructive">
          <AlertDescription>{formError}</AlertDescription>
        </Alert>
      )}
      <FormField label="Email" htmlFor="email" errors={fieldErrors.email}>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          aria-invalid={!!fieldErrors.email}
        />
      </FormField>
      <FormField
        label="Password"
        htmlFor="password"
        errors={fieldErrors.password}
      >
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          aria-invalid={!!fieldErrors.password}
        />
      </FormField>
      <div className="-mt-2 text-right text-sm">
        <Link href="/forgot-password" className="text-primary hover:underline">
          Forgot your password?
        </Link>
      </div>
      <Button type="submit" size="lg" disabled={pending}>
        {pending && <Loader2 className="animate-spin" />}
        Log in
      </Button>
    </form>
  );
}
