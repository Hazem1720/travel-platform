"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, Pencil, UserX } from "lucide-react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { FormField } from "@/components/common/form-field";
import { NativeSelect } from "@/components/common/native-select";
import { Reveal } from "@/components/itineraries/reveal";
import { useSession } from "@/components/providers/session-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ApiError, api, errorMessage, unwrap } from "@/lib/api/client";
import type { FieldErrors } from "@/lib/api/errors";
import { CURRENCIES, type Currency } from "@/lib/itineraries/edit";
import { FIELD_TILE } from "@/lib/field-styles";
import { PLATFORM_CURRENCY_NAME } from "@/lib/money";

/**
 * ACC-09: edit my name, phone and preferred currency. Saved only when every
 * field passes; the backend's messages show under the fields. The currency
 * is the one trip budgets are shown in (ITN-18).
 */
export function ProfileEditor({
  user,
}: {
  user: { name: string; phone: string; preferredCurrency: Currency };
}) {
  const router = useRouter();
  const { reload } = useSession();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    name: user.name,
    phone: user.phone ?? "",
    preferredCurrency: user.preferredCurrency,
  });
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    try {
      await unwrap(
        api.PATCH("/api/users/me", {
          body: {
            name: form.name.trim(),
            phone: form.phone.trim() || undefined,
            preferredCurrency: form.preferredCurrency,
          },
        }),
      );
      toast.success("Your details are saved");
      await reload();
      router.refresh();
      setOpen(false);
    } catch (err) {
      if (err instanceof ApiError) setErrors(err.fieldErrors);
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid gap-3">
      <div>
        <Button
          variant="outline"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
        >
          <Pencil /> Edit details
        </Button>
      </div>
      <Reveal open={open}>
        <form
          onSubmit={save}
          noValidate
          className="grid gap-4 rounded-[20px] border bg-card p-5 text-card-foreground sm:grid-cols-2 sm:p-6"
        >
          <FormField
            label="Name"
            htmlFor="p-name"
            errors={errors.name}
            className="sm:col-span-2"
          >
            <Input
              id="p-name"
              value={form.name}
              maxLength={100}
              autoComplete="name"
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              aria-invalid={!!errors.name}
              className={FIELD_TILE}
            />
          </FormField>
          <FormField
            label="Phone (optional)"
            htmlFor="p-phone"
            errors={errors.phone}
            hint="Digits, spaces or dashes, with an optional +."
          >
            <Input
              id="p-phone"
              type="tel"
              value={form.phone}
              autoComplete="tel"
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              aria-invalid={!!errors.phone}
              className={`${FIELD_TILE} tabular-nums`}
            />
          </FormField>
          <FormField
            label="Preferred currency"
            htmlFor="p-currency"
            errors={errors.preferredCurrency}
            hint={`Trip budgets are shown in it. Booking prices stay in ${PLATFORM_CURRENCY_NAME}.`}
          >
            <NativeSelect
              id="p-currency"
              value={form.preferredCurrency}
              onChange={(e) =>
                setForm({
                  ...form,
                  preferredCurrency: e.target.value as Currency,
                })
              }
              className={FIELD_TILE}
            >
              {CURRENCIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </NativeSelect>
          </FormField>
          <div className="flex gap-2 sm:col-span-2">
            <Button
              type="submit"
              disabled={saving || !form.name.trim()}
              className="font-bold"
            >
              {saving && <Loader2 className="animate-spin" />}
              Save details
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
          </div>
        </form>
      </Reveal>
    </div>
  );
}

/**
 * ACC-12: deactivate my own account after confirming. Refused while I have
 * an upcoming confirmed booking; the backend says so. Afterwards every
 * session ends and I land on the homepage.
 */
export function DeactivateAccount() {
  const router = useRouter();
  const { setUser } = useSession();

  return (
    <section
      aria-labelledby="leave-title"
      className="grid gap-3 rounded-[20px] border-2 border-dashed border-destructive/40 bg-card p-5 text-card-foreground sm:p-6"
    >
      <h2
        id="leave-title"
        className="font-sans text-lg font-bold tracking-normal"
      >
        Deactivate your account
      </h2>
      <p className="text-muted-foreground">
        You will not be able to log in again. Your stories and public trips are
        hidden, and your comments and reviews show as &ldquo;Deleted
        user&rdquo;. Not possible while you have an upcoming confirmed flight or
        stay.
      </p>
      <div>
        <ConfirmDialog
          title="Deactivate your account?"
          description="You are logged out everywhere and cannot log in again. This cannot be undone from Wayfare."
          confirmLabel="Deactivate my account"
          onConfirm={async () => {
            try {
              await unwrap(api.DELETE("/api/users/me"));
              setUser(null);
              toast.success("Your account is deactivated. Goodbye.");
              router.replace("/");
              router.refresh();
            } catch (err) {
              toast.error(errorMessage(err));
            }
          }}
        >
          <Button variant="destructive">
            <UserX /> Deactivate account
          </Button>
        </ConfirmDialog>
      </div>
    </section>
  );
}
