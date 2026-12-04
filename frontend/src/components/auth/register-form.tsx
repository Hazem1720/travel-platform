"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { FormField } from "@/components/common/form-field";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ApiError, api, errorMessage, unwrap } from "@/lib/api/client";
import type { FieldErrors } from "@/lib/api/errors";

/** ACC-01: sign up as a traveller, then log in. */
export function RegisterForm({ next }: { next: string | null }) {
  const router = useRouter();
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
      await unwrap(
        api.POST("/api/auth/register", {
          body: {
            name: String(form.get("name")),
            email: String(form.get("email")),
            password: String(form.get("password")),
            acceptTerms: form.get("acceptTerms") === "on",
          },
        }),
      );
      toast.success("Account created. Please log in.");
      const params = new URLSearchParams({ registered: "1" });
      if (next) params.set("next", next);
      router.push(`/login?${params}`);
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.fieldErrors).length) {
        setFieldErrors(err.fieldErrors);
      } else if (err instanceof ApiError && err.status === 409) {
        setFieldErrors({ email: [err.message] });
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
      <FormField label="Full name" htmlFor="name" errors={fieldErrors.name}>
        <Input
          id="name"
          name="name"
          autoComplete="name"
          required
          aria-invalid={!!fieldErrors.name}
        />
      </FormField>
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
        hint="At least 8 characters, with a letter and a digit."
      >
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          aria-invalid={!!fieldErrors.password}
        />
      </FormField>
      <div className="grid gap-1">
        <label className="flex items-start gap-2 text-sm">
          <input
            type="checkbox"
            name="acceptTerms"
            className="mt-0.5 size-4 accent-primary"
            aria-invalid={!!fieldErrors.acceptTerms}
          />
          <span>
            I accept the{" "}
            <Link href="/terms" className="text-primary hover:underline">
              terms and privacy policy
            </Link>
            .
          </span>
        </label>
        {fieldErrors.acceptTerms && (
          <p className="text-sm text-destructive">
            {fieldErrors.acceptTerms[0]}
          </p>
        )}
      </div>
      <Button type="submit" size="lg" disabled={pending}>
        {pending && <Loader2 className="animate-spin" />}
        Create account
      </Button>
    </form>
  );
}
