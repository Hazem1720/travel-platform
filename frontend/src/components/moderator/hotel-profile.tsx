"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { ImagePlus, Loader2, Plus, Star, Trash2, X } from "lucide-react";
import { toast } from "sonner";

import { FormField } from "@/components/common/form-field";
import { NativeSelect } from "@/components/common/native-select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ApiError, api, errorMessage, unwrap } from "@/lib/api/client";
import type { FieldErrors } from "@/lib/api/errors";
import { amenityLabel } from "@/lib/hotels/search";
import { badImage, uploadImages } from "@/lib/upload";
import { cn } from "@/lib/utils";

const tile =
  "h-11 rounded-xl border-transparent bg-muted px-4 font-semibold shadow-none dark:bg-muted";
const card =
  "grid gap-5 rounded-[20px] border bg-card p-5 text-card-foreground sm:p-6";
const title = "font-sans text-xl font-bold tracking-normal";

type Hotel = {
  _id: string;
  name: string;
  address: string;
  cityId: string;
  countryCode: string;
  description: string;
  starClass: number;
  amenities: string[];
  images: string[];
  checkInTime: string;
  checkOutTime: string;
  cancellationTiers: { daysBefore: number; refundPercent: number }[];
};

type City = { id: string; name: string; countryCode: string };

/** HTL-01: the hotel's name, address, city, description, stars, amenities. */
export function HotelProfileForm({
  hotel,
  cities,
}: {
  hotel: Hotel;
  cities: City[];
}) {
  const router = useRouter();
  const [form, setForm] = useState({
    name: hotel.name,
    address: hotel.address,
    cityId: hotel.cityId,
    description: hotel.description,
    starClass: hotel.starClass,
  });
  const [amenities, setAmenities] = useState(hotel.amenities);
  const [draft, setDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});

  function addAmenity() {
    const a = draft.trim().toLowerCase();
    if (a && !amenities.includes(a)) setAmenities([...amenities, a]);
    setDraft("");
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    const city = cities.find((c) => c.id === form.cityId);
    try {
      await unwrap(
        api.PATCH("/api/hotels/{id}", {
          params: { path: { id: hotel._id } },
          body: {
            ...form,
            name: form.name.trim(),
            address: form.address.trim(),
            description: form.description.trim(),
            countryCode: city?.countryCode ?? hotel.countryCode,
            amenities,
          },
        }),
      );
      toast.success("Hotel profile saved");
      router.refresh();
    } catch (err) {
      if (err instanceof ApiError) setErrors(err.fieldErrors);
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} noValidate className={card}>
      <h2 className={title}>Profile</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Name" htmlFor="h-name" errors={errors.name}>
          <Input
            id="h-name"
            value={form.name}
            maxLength={120}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className={tile}
          />
        </FormField>
        <FormField label="City" htmlFor="h-city" errors={errors.cityId}>
          <NativeSelect
            id="h-city"
            value={form.cityId}
            onChange={(e) => setForm({ ...form, cityId: e.target.value })}
            className={tile}
          >
            {cities.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField
          label="Address"
          htmlFor="h-address"
          errors={errors.address}
          className="sm:col-span-2"
        >
          <Input
            id="h-address"
            value={form.address}
            maxLength={250}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            className={tile}
          />
        </FormField>
        <FormField
          label="Description"
          htmlFor="h-desc"
          errors={errors.description}
          className="sm:col-span-2"
        >
          <Textarea
            id="h-desc"
            value={form.description}
            maxLength={2000}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="What guests should know about the hotel"
          />
        </FormField>
      </div>

      <fieldset>
        <legend className="mb-2 text-sm font-medium">Star class</legend>
        <div
          role="radiogroup"
          className="inline-flex gap-1 rounded-xl bg-muted p-1"
        >
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={form.starClass === n}
              aria-label={`${n} star${n === 1 ? "" : "s"}`}
              onClick={() => setForm({ ...form, starClass: n })}
              className={cn(
                "grid size-10 cursor-pointer place-items-center rounded-lg transition-colors duration-150 ease-out focus-visible:ring-4 focus-visible:ring-ring/50 focus-visible:outline-none",
                n <= form.starClass
                  ? "text-primary"
                  : "text-muted-foreground/40 hover:text-muted-foreground",
                form.starClass === n && "bg-card shadow-sm",
              )}
            >
              <Star
                className={cn("size-5", n <= form.starClass && "fill-current")}
              />
            </button>
          ))}
        </div>
      </fieldset>

      <FormField
        label="Amenities"
        htmlFor="h-amenity"
        hint="Press Enter to add, for example wifi, pool or breakfast."
      >
        <div className="grid gap-2">
          <Input
            id="h-amenity"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === ",") {
                e.preventDefault();
                addAmenity();
              }
            }}
            className={tile}
          />
          {amenities.length > 0 && (
            <ul className="flex flex-wrap gap-1.5">
              {amenities.map((a) => (
                <li key={a}>
                  <button
                    type="button"
                    onClick={() =>
                      setAmenities(amenities.filter((x) => x !== a))
                    }
                    aria-label={`Remove ${amenityLabel(a)}`}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-secondary px-3 py-1 text-sm font-semibold text-secondary-foreground transition-colors duration-150 hover:bg-destructive/15"
                  >
                    {amenityLabel(a)} <X className="size-3.5" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </FormField>

      <div>
        <Button type="submit" disabled={saving} className="font-bold">
          {saving && <Loader2 className="animate-spin" />}
          Save profile
        </Button>
      </div>
    </form>
  );
}

/** HTL-01 / GEN-08: up to 5 photos, added and removed one by one. */
export function HotelPhotos({ hotel }: { hotel: Hotel }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const room = 5 - hotel.images.length;

  async function add(files: File[]) {
    const bad = badImage(files);
    if (bad) return toast.error(bad);
    setBusy(true);
    try {
      await uploadImages(
        `/api/hotels/${hotel._id}/images`,
        files.slice(0, room),
      );
      toast.success("Photos added");
      router.refresh();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function remove(url: string) {
    setBusy(true);
    try {
      await unwrap(
        api.DELETE("/api/hotels/{id}/images/{imageId}", {
          params: { path: { id: hotel._id, imageId: url.split("/").pop()! } },
        }),
      );
      router.refresh();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={card} aria-labelledby="photos-title">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="photos-title" className={title}>
          Photos
        </h2>
        <span className="font-mono text-sm text-muted-foreground tabular-nums">
          {hotel.images.length}/5
        </span>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {hotel.images.map((url, i) => (
          <div
            key={url}
            className="relative aspect-[4/3] overflow-hidden rounded-xl border"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={url} alt="" className="size-full object-cover" />
            {i === 0 && (
              <span className="absolute bottom-2 left-2 rounded-full bg-card/90 px-2 py-0.5 text-xs font-bold">
                Cover
              </span>
            )}
            <button
              type="button"
              disabled={busy}
              onClick={() => remove(url)}
              aria-label="Remove this photo"
              className="absolute top-2 right-2 grid size-8 cursor-pointer place-items-center rounded-full bg-card/90 text-destructive shadow-sm"
            >
              <Trash2 className="size-4" />
            </button>
          </div>
        ))}
        {room > 0 && (
          <button
            type="button"
            disabled={busy}
            onClick={() => input.current?.click()}
            className="grid aspect-[4/3] cursor-pointer place-items-center rounded-xl border-2 border-dashed text-muted-foreground transition-colors duration-150 hover:border-primary hover:text-primary focus-visible:ring-4 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <span className="grid justify-items-center gap-1 text-sm font-semibold">
              {busy ? (
                <Loader2 className="size-6 animate-spin" />
              ) : (
                <ImagePlus className="size-6" aria-hidden />
              )}
              Add photos
            </span>
          </button>
        )}
      </div>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png"
        multiple
        hidden
        onChange={(e) => {
          add(Array.from(e.target.files ?? []));
          e.target.value = "";
        }}
      />
      <p className="text-sm text-muted-foreground">
        JPG or PNG, up to 5 MB each. The first photo is the cover in search.
      </p>
    </section>
  );
}

/** HTL-09 / HTL-10: check-in and check-out times and the refund tiers. */
export function HotelPolicies({ hotel }: { hotel: Hotel }) {
  const router = useRouter();
  const [checkIn, setCheckIn] = useState(hotel.checkInTime);
  const [checkOut, setCheckOut] = useState(hotel.checkOutTime);
  const [tiers, setTiers] = useState(
    [...hotel.cancellationTiers].sort((a, b) => b.daysBefore - a.daysBefore),
  );
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});

  function setTier(i: number, key: "daysBefore" | "refundPercent", v: string) {
    setTiers(tiers.map((t, j) => (j === i ? { ...t, [key]: Number(v) } : t)));
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    try {
      await unwrap(
        api.PUT("/api/hotels/{id}/policies", {
          params: { path: { id: hotel._id } },
          body: {
            checkInTime: checkIn,
            checkOutTime: checkOut,
            cancellationTiers: tiers,
          },
        }),
      );
      toast.success("Policies saved. New bookings use them.");
      router.refresh();
    } catch (err) {
      if (err instanceof ApiError) setErrors(err.fieldErrors);
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  const tierErrors = Object.entries(errors)
    .filter(([k]) => k.startsWith("cancellationTiers"))
    .flatMap(([, m]) => m);

  return (
    <form onSubmit={save} noValidate className={card}>
      <h2 className={title}>Policies</h2>
      <div className="grid grid-cols-2 gap-4">
        <FormField
          label="Check-in from"
          htmlFor="h-in"
          errors={errors.checkInTime}
        >
          <Input
            id="h-in"
            type="time"
            value={checkIn}
            onChange={(e) => setCheckIn(e.target.value)}
            className={`${tile} tabular-nums`}
          />
        </FormField>
        <FormField
          label="Check-out by"
          htmlFor="h-out"
          errors={errors.checkOutTime}
        >
          <Input
            id="h-out"
            type="time"
            value={checkOut}
            onChange={(e) => setCheckOut(e.target.value)}
            className={`${tile} tabular-nums`}
          />
        </FormField>
      </div>

      <fieldset className="grid gap-3">
        <legend className="mb-1 text-sm font-medium">
          Refund when a guest cancels
        </legend>
        <p className="-mt-1 text-sm text-muted-foreground">
          The tier with the most days that still fits applies. Later than every
          tier, there is no refund.
        </p>
        {tiers.map((t, i) => (
          <div key={i} className="flex flex-wrap items-center gap-2 text-sm">
            <Input
              aria-label="Days before check-in"
              type="number"
              min={0}
              value={t.daysBefore}
              onChange={(e) => setTier(i, "daysBefore", e.target.value)}
              className={`${tile} w-20 tabular-nums`}
            />
            <span>or more days before check-in:</span>
            <Input
              aria-label="Refund percent"
              type="number"
              min={0}
              max={100}
              value={t.refundPercent}
              onChange={(e) => setTier(i, "refundPercent", e.target.value)}
              className={`${tile} w-20 tabular-nums`}
            />
            <span>% back</span>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="text-destructive"
              aria-label="Remove this tier"
              onClick={() => setTiers(tiers.filter((_, j) => j !== i))}
            >
              <Trash2 />
            </Button>
          </div>
        ))}
        {tierErrors.length > 0 && (
          <p className="text-sm text-destructive">{tierErrors[0]}</p>
        )}
        <div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              setTiers([...tiers, { daysBefore: 0, refundPercent: 0 }])
            }
          >
            <Plus /> Add a tier
          </Button>
        </div>
      </fieldset>

      <div>
        <Button type="submit" disabled={saving} className="font-bold">
          {saving && <Loader2 className="animate-spin" />}
          Save policies
        </Button>
      </div>
    </form>
  );
}
