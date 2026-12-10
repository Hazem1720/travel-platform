"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { BedDouble, Loader2, Plane, UserPlus } from "lucide-react";
import { toast } from "sonner";

import { FormField } from "@/components/common/form-field";
import { NativeSelect } from "@/components/common/native-select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ApiError, api, errorMessage, unwrap } from "@/lib/api/client";
import type { FieldErrors } from "@/lib/api/errors";
import { cn } from "@/lib/utils";

const tile =
  "h-11 rounded-xl border-transparent bg-muted px-4 font-semibold shadow-none dark:bg-muted";
const card =
  "grid content-start gap-5 rounded-[20px] border bg-card p-5 text-card-foreground sm:p-6";

type Kind = "hotel" | "airline";
type Known = { id: string; name: string; type: Kind };
type City = { id: string; name: string; countryCode: string };

/**
 * HTL-01 / FLT-01 / ACC-13: add a hotel or an airline, then create the
 * moderator who runs it. A provider just added is picked for the moderator
 * form; any other is chosen from the ones with bookings or pasted by id.
 */
export function ProviderOnboarding({
  known,
  cities,
}: {
  known: Known[];
  cities: City[];
}) {
  const router = useRouter();
  const [kind, setKind] = useState<Kind>("hotel");
  const [p, setP] = useState({
    name: "",
    code: "",
    address: "",
    cityId: cities[0]?.id ?? "",
    stars: "3",
  });
  const [created, setCreated] = useState<Known[]>([]);
  const [m, setM] = useState({
    name: "",
    email: "",
    providerId: "",
    temp: "",
  });
  const [busy, setBusy] = useState<"provider" | "moderator" | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const options = [
    ...created,
    ...known.filter((k) => !created.some((c) => c.id === k.id)),
  ];
  const chosen = options.find((o) => o.id === m.providerId);
  const role =
    (chosen?.type ?? kind) === "hotel"
      ? "hotel_moderator"
      : "airline_moderator";

  async function addProvider(e: React.FormEvent) {
    e.preventDefault();
    setBusy("provider");
    setErrors({});
    try {
      const city = cities.find((c) => c.id === p.cityId);
      const result =
        kind === "hotel"
          ? await unwrap(
              api.POST("/api/hotels", {
                body: {
                  name: p.name.trim(),
                  address: p.address.trim(),
                  cityId: p.cityId,
                  countryCode: city?.countryCode ?? "",
                  starClass: Number(p.stars),
                },
              }),
            )
          : await unwrap(
              api.POST("/api/airlines", {
                body: {
                  name: p.name.trim(),
                  code: p.code.trim().toUpperCase(),
                },
              }),
            );
      const id = (result as unknown as { _id: string })._id;
      setCreated((now) => [{ id, name: p.name.trim(), type: kind }, ...now]);
      setM((now) => ({ ...now, providerId: id }));
      setP({ ...p, name: "", code: "", address: "" });
      toast.success(`${p.name.trim()} added. Create its moderator next.`);
      document
        .getElementById("new-moderator")
        ?.scrollIntoView({ behavior: "smooth" });
    } catch (err) {
      if (err instanceof ApiError) setErrors(err.fieldErrors);
      toast.error(errorMessage(err));
    } finally {
      setBusy(null);
    }
  }

  async function addModerator(e: React.FormEvent) {
    e.preventDefault();
    setBusy("moderator");
    setErrors({});
    try {
      await unwrap(
        api.POST("/api/admin/moderators", {
          body: {
            name: m.name.trim(),
            email: m.email.trim(),
            role,
            providerId: m.providerId.trim(),
            temporaryPassword: m.temp,
          },
        }),
      );
      toast.success(
        `${m.name.trim()} can log in now and must change the temporary password first.`,
      );
      setM({ name: "", email: "", providerId: "", temp: "" });
      router.refresh();
    } catch (err) {
      if (err instanceof ApiError) setErrors(err.fieldErrors);
      toast.error(errorMessage(err));
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <form onSubmit={addProvider} noValidate className={card}>
        <h2 className="font-sans text-xl font-bold tracking-normal">
          Add a hotel or an airline
        </h2>
        <div
          role="radiogroup"
          aria-label="What to add"
          className="inline-flex w-fit gap-1 rounded-xl bg-muted p-1"
        >
          {(
            [
              { v: "hotel", l: "Hotel", Icon: BedDouble },
              { v: "airline", l: "Airline", Icon: Plane },
            ] as const
          ).map(({ v, l, Icon }) => (
            <button
              key={v}
              type="button"
              role="radio"
              aria-checked={kind === v}
              onClick={() => setKind(v)}
              className={cn(
                "inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg px-4 text-sm font-bold transition-colors duration-150 ease-out focus-visible:ring-4 focus-visible:ring-ring/50 focus-visible:outline-none",
                kind === v
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Icon className="size-4" aria-hidden /> {l}
            </button>
          ))}
        </div>
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_8rem]">
          <FormField
            label="Name"
            htmlFor="p-name"
            errors={errors.name}
            className={kind === "hotel" ? "sm:col-span-2" : ""}
          >
            <Input
              id="p-name"
              value={p.name}
              onChange={(e) => setP({ ...p, name: e.target.value })}
              className={tile}
            />
          </FormField>
          {kind === "airline" ? (
            <FormField label="Code" htmlFor="p-code" errors={errors.code}>
              <Input
                id="p-code"
                value={p.code}
                maxLength={3}
                placeholder="NP"
                onChange={(e) =>
                  setP({ ...p, code: e.target.value.toUpperCase() })
                }
                className={`${tile} font-mono uppercase`}
              />
            </FormField>
          ) : (
            <>
              <FormField
                label="Address"
                htmlFor="p-address"
                errors={errors.address}
                className="sm:col-span-2"
              >
                <Input
                  id="p-address"
                  value={p.address}
                  onChange={(e) => setP({ ...p, address: e.target.value })}
                  className={tile}
                />
              </FormField>
              <FormField label="City" htmlFor="p-city" errors={errors.cityId}>
                <NativeSelect
                  id="p-city"
                  value={p.cityId}
                  onChange={(e) => setP({ ...p, cityId: e.target.value })}
                  className={tile}
                >
                  {cities.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </NativeSelect>
              </FormField>
              <FormField label="Stars" htmlFor="p-stars">
                <NativeSelect
                  id="p-stars"
                  value={p.stars}
                  onChange={(e) => setP({ ...p, stars: e.target.value })}
                  className={tile}
                >
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n}>{n}</option>
                  ))}
                </NativeSelect>
              </FormField>
            </>
          )}
        </div>
        <p className="-mt-2 text-sm text-muted-foreground">
          Its moderator fills in the rest: photos, rooms or flights, and
          policies.
        </p>
        <div>
          <Button
            type="submit"
            disabled={busy !== null || !p.name.trim()}
            className="font-bold"
          >
            {busy === "provider" && <Loader2 className="animate-spin" />}
            Add {kind}
          </Button>
        </div>
      </form>

      <form
        id="new-moderator"
        onSubmit={addModerator}
        noValidate
        className={cn(card, "scroll-mt-24")}
      >
        <h2 className="font-sans text-xl font-bold tracking-normal">
          Create a moderator
        </h2>
        <FormField label="Runs" htmlFor="m-provider" errors={errors.providerId}>
          <NativeSelect
            id="m-provider"
            value={
              options.some((o) => o.id === m.providerId) ? m.providerId : ""
            }
            onChange={(e) => setM({ ...m, providerId: e.target.value })}
            className={tile}
          >
            <option value="">Choose a hotel or airline</option>
            {options.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name} ({o.type})
              </option>
            ))}
          </NativeSelect>
        </FormField>
        {!chosen && (
          <FormField
            label="Or paste its id"
            htmlFor="m-provider-id"
            hint={`Read as ${kind === "hotel" ? "a hotel" : "an airline"}, following the switch on the left.`}
          >
            <Input
              id="m-provider-id"
              value={m.providerId}
              onChange={(e) => setM({ ...m, providerId: e.target.value })}
              className={`${tile} font-mono`}
            />
          </FormField>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Name" htmlFor="m-name" errors={errors.name}>
            <Input
              id="m-name"
              value={m.name}
              onChange={(e) => setM({ ...m, name: e.target.value })}
              className={tile}
            />
          </FormField>
          <FormField label="Email" htmlFor="m-email" errors={errors.email}>
            <Input
              id="m-email"
              type="email"
              autoComplete="off"
              value={m.email}
              onChange={(e) => setM({ ...m, email: e.target.value })}
              className={tile}
            />
          </FormField>
        </div>
        <FormField
          label="Temporary password"
          htmlFor="m-temp"
          errors={errors.temporaryPassword}
          hint="8+ characters with a letter and a digit. They must change it at first login."
        >
          <Input
            id="m-temp"
            type="text"
            autoComplete="off"
            value={m.temp}
            onChange={(e) => setM({ ...m, temp: e.target.value })}
            className={`${tile} font-mono`}
          />
        </FormField>
        <div>
          <Button
            type="submit"
            disabled={
              busy !== null ||
              !m.name.trim() ||
              !m.email.trim() ||
              !m.providerId.trim() ||
              m.temp.length < 8
            }
            className="font-bold"
          >
            {busy === "moderator" ? (
              <Loader2 className="animate-spin" />
            ) : (
              <UserPlus />
            )}
            Create {role === "hotel_moderator" ? "hotel" : "airline"} moderator
          </Button>
        </div>
      </form>
    </div>
  );
}
