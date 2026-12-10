"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Check, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { FormField } from "@/components/common/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ApiError, api, errorMessage, unwrap } from "@/lib/api/client";
import type { FieldErrors } from "@/lib/api/errors";
import { cn } from "@/lib/utils";

const tile =
  "h-11 rounded-xl border-transparent bg-muted px-4 font-semibold shadow-none dark:bg-muted";

type Country = { code: string; name: string };

/**
 * ITN-01: a trip's title, countries and start date. Creates a new trip and
 * opens it, or (with `itineraryId`) saves the changes in place.
 */
export function TripDetailsForm({
  countries,
  itineraryId,
  initial,
  today,
  onDone,
}: {
  countries: Country[];
  itineraryId?: string;
  initial?: { title: string; countries: string[]; startDate: string };
  today: string;
  onDone?: () => void;
}) {
  const router = useRouter();
  const [title, setTitle] = useState(initial?.title ?? "");
  const [picked, setPicked] = useState<string[]>(initial?.countries ?? []);
  const [startDate, setStartDate] = useState(initial?.startDate ?? "");
  const [pending, setPending] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});

  // A field's error goes as soon as it is edited (GEN-02).
  const clear = (field: string) =>
    setErrors((now) => {
      if (!now[field]) return now;
      const rest = { ...now };
      delete rest[field];
      return rest;
    });

  function toggle(code: string) {
    clear("countries");
    setPicked((now) =>
      now.includes(code) ? now.filter((c) => c !== code) : [...now, code],
    );
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    // GEN-02: the backend's rules, checked first and said plainly.
    const found: FieldErrors = {};
    if (!title.trim()) found.title = ["Give the trip a name."];
    if (!startDate) found.startDate = ["Pick the day the trip starts."];
    else if (!itineraryId && startDate < today) {
      found.startDate = ["Pick today or a later day."];
    }
    if (!picked.length) found.countries = ["Pick at least one country."];
    if (Object.keys(found).length) {
      setErrors(found);
      const first = found.title
        ? "trip-title"
        : found.startDate
          ? "trip-start"
          : null;
      if (first) document.getElementById(first)?.focus();
      return;
    }
    setPending(true);
    setErrors({});
    const body = { title: title.trim(), countries: picked, startDate };
    try {
      if (itineraryId) {
        await unwrap(
          api.PATCH("/api/itineraries/{id}", {
            params: { path: { id: itineraryId } },
            body,
          }),
        );
        toast.success("Trip details saved");
        router.refresh();
        onDone?.();
        setPending(false);
      } else {
        const trip = await unwrap(api.POST("/api/itineraries", { body }));
        toast.success("Trip created. Add your first day.");
        router.push(`/my/itineraries/${trip._id}`);
      }
    } catch (err) {
      if (err instanceof ApiError) setErrors(err.fieldErrors);
      toast.error(errorMessage(err));
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="grid gap-5">
      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_220px]">
        <FormField label="Title" htmlFor="trip-title" errors={errors.title}>
          <Input
            id="trip-title"
            value={title}
            onChange={(e) => {
              clear("title");
              setTitle(e.target.value);
            }}
            maxLength={100}
            placeholder="Four days in Tokyo"
            required
            aria-invalid={!!errors.title}
            className={tile}
          />
        </FormField>
        <FormField
          label="Start date"
          htmlFor="trip-start"
          errors={errors.startDate}
        >
          <Input
            id="trip-start"
            type="date"
            min={itineraryId ? undefined : today}
            value={startDate}
            onChange={(e) => {
              clear("startDate");
              setStartDate(e.target.value);
            }}
            required
            aria-invalid={!!errors.startDate}
            className={tile}
          />
        </FormField>
      </div>

      <fieldset className="grid gap-2">
        <legend className="mb-2 text-sm font-medium">Countries</legend>
        <div className="flex flex-wrap gap-2">
          {countries.map((c) => {
            const on = picked.includes(c.code);
            return (
              <label
                key={c.code}
                className={cn(
                  "inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border-2 px-4 text-sm font-semibold transition-colors duration-150 ease-out has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-ring/50",
                  on
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-transparent bg-muted text-foreground hover:border-border",
                )}
              >
                <input
                  type="checkbox"
                  className="sr-only"
                  checked={on}
                  onChange={() => toggle(c.code)}
                />
                <Check
                  aria-hidden
                  className={cn(
                    "size-4 transition-[opacity,scale] duration-150 ease-out motion-reduce:scale-100",
                    on ? "scale-100 opacity-100" : "-ml-6 scale-50 opacity-0",
                  )}
                />
                {c.name}
              </label>
            );
          })}
        </div>
        {errors.countries?.length ? (
          <p className="text-sm text-destructive" role="alert">
            {errors.countries[0]}
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">
            Pick at least one. Each day is then set to a city.
          </p>
        )}
      </fieldset>

      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={pending} className="font-bold">
          {pending && <Loader2 className="animate-spin" />}
          {itineraryId ? "Save details" : "Create trip"}
        </Button>
        {onDone && (
          <Button type="button" variant="ghost" onClick={onDone}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}
