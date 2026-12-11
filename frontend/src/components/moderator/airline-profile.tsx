"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { ImagePlus, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { FormField } from "@/components/common/form-field";
import { AirlineLogo } from "@/components/flights/flight-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ApiError, api, errorMessage, unwrap } from "@/lib/api/client";
import type { FieldErrors } from "@/lib/api/errors";
import { badImage } from "@/lib/upload";

import { TiersEditor, type Tier } from "./tiers-editor";
import { FIELD_TILE } from "@/lib/field-styles";
import { PLATFORM_CURRENCY_SYMBOL } from "@/lib/money";

const card =
  "grid gap-5 rounded-[20px] border bg-card p-5 text-card-foreground sm:p-6";
const title = "font-sans text-xl font-bold tracking-normal";

type Airline = {
  _id: string;
  name: string;
  code: string;
  logo: string | null;
  extraBagPrice: number | null;
  maxExtraBags: number;
  cancellationTiers: Tier[];
};

/** Runs one save: toast, refresh, field errors. */
function useSave() {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  async function save(fn: () => Promise<unknown>, done: string) {
    setSaving(true);
    setErrors({});
    try {
      await fn();
      toast.success(done);
      router.refresh();
    } catch (err) {
      if (err instanceof ApiError) setErrors(err.fieldErrors);
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }
  return { save, saving, errors };
}

/** FLT-01: the airline's name, two-letter code and logo. */
export function AirlineProfileForm({ airline }: { airline: Airline }) {
  const { save, saving, errors } = useSave();
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(airline.name);
  const [code, setCode] = useState(airline.code);
  const [uploading, setUploading] = useState(false);

  async function upload(file: File | undefined) {
    if (!file) return;
    const bad = badImage([file]);
    if (bad) return toast.error(bad);
    setUploading(true);
    try {
      const form = new FormData();
      form.append("logo", file);
      const res = await fetch(`/api/airlines/${airline._id}/logo`, {
        method: "POST",
        body: form,
      });
      if (!res.ok) {
        throw new ApiError(res.status, await res.json().catch(() => null));
      }
      toast.success("Logo updated");
      router.refresh();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setUploading(false);
    }
  }

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        save(
          () =>
            unwrap(
              api.PATCH("/api/airlines/{id}", {
                params: { path: { id: airline._id } },
                body: { name: name.trim(), code: code.trim().toUpperCase() },
              }),
            ),
          "Airline profile saved",
        );
      }}
      className={card}
    >
      <h2 className={title}>Profile</h2>
      <div className="flex items-center gap-4">
        <AirlineLogo
          name={airline.name}
          logo={airline.logo}
          className="size-16 text-lg"
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={uploading}
          onClick={() => input.current?.click()}
        >
          {uploading ? <Loader2 className="animate-spin" /> : <ImagePlus />}
          {airline.logo ? "Change logo" : "Upload logo"}
        </Button>
        <input
          ref={input}
          type="file"
          accept="image/jpeg,image/png"
          hidden
          onChange={(e) => {
            upload(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_8rem]">
        <FormField label="Name" htmlFor="a-name" errors={errors.name}>
          <Input
            id="a-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={FIELD_TILE}
          />
        </FormField>
        <FormField label="Code" htmlFor="a-code" errors={errors.code}>
          <Input
            id="a-code"
            value={code}
            maxLength={3}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            className={`${FIELD_TILE} font-mono uppercase`}
          />
        </FormField>
      </div>
      <div>
        <Button type="submit" disabled={saving} className="font-bold">
          {saving && <Loader2 className="animate-spin" />}
          Save profile
        </Button>
      </div>
    </form>
  );
}

/** FLT-08: the price of an extra bag and how many a passenger may add. */
export function BaggagePolicyForm({ airline }: { airline: Airline }) {
  const { save, saving, errors } = useSave();
  const [price, setPrice] = useState(
    airline.extraBagPrice != null ? String(airline.extraBagPrice / 100) : "",
  );
  const [max, setMax] = useState(String(airline.maxExtraBags ?? 0));

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        save(
          () =>
            unwrap(
              api.PUT("/api/airlines/{id}/baggage-policy", {
                params: { path: { id: airline._id } },
                body: {
                  extraBagPrice: Math.round(Number(price) * 100),
                  maxExtraBags: Number(max),
                },
              }),
            ),
          "Baggage policy saved",
        );
      }}
      className={card}
    >
      <h2 className={title}>Extra bags</h2>
      <div className="grid grid-cols-2 gap-4">
        <FormField
          label={`Price per bag (${PLATFORM_CURRENCY_SYMBOL})`}
          htmlFor="b-price"
          errors={errors.extraBagPrice}
        >
          <Input
            id="b-price"
            type="number"
            min={0.01}
            step="0.01"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            className={`${FIELD_TILE} tabular-nums`}
          />
        </FormField>
        <FormField
          label="Most per passenger"
          htmlFor="b-max"
          errors={errors.maxExtraBags}
        >
          <Input
            id="b-max"
            type="number"
            min={0}
            value={max}
            onChange={(e) => setMax(e.target.value)}
            className={`${FIELD_TILE} tabular-nums`}
          />
        </FormField>
      </div>
      <p className="-mt-2 text-sm text-muted-foreground">
        Each extra bag can weigh as much as the cabin&apos;s free bags. Set 0 to
        sell no extra bags.
      </p>
      <div>
        <Button
          type="submit"
          disabled={saving || price === ""}
          className="font-bold"
        >
          {saving && <Loader2 className="animate-spin" />}
          Save extra bags
        </Button>
      </div>
    </form>
  );
}

/** FLT-09: refund tiers by days before departure. */
export function CancellationPolicyForm({ airline }: { airline: Airline }) {
  const { save, saving, errors } = useSave();
  const [tiers, setTiers] = useState(
    [...airline.cancellationTiers].sort((a, b) => b.daysBefore - a.daysBefore),
  );
  const tierError = Object.entries(errors)
    .filter(([k]) => k.startsWith("tiers"))
    .flatMap(([, m]) => m)[0];

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        save(
          () =>
            unwrap(
              api.PUT("/api/airlines/{id}/cancellation-policy", {
                params: { path: { id: airline._id } },
                body: { tiers },
              }),
            ),
          "Cancellation policy saved. New bookings use it.",
        );
      }}
      className={card}
    >
      <h2 className={title}>Cancellation</h2>
      <TiersEditor
        tiers={tiers}
        onChange={setTiers}
        before="departure"
        error={tierError}
      />
      <div>
        <Button type="submit" disabled={saving} className="font-bold">
          {saving && <Loader2 className="animate-spin" />}
          Save cancellation policy
        </Button>
      </div>
    </form>
  );
}
