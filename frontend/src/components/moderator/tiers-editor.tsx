"use client";

import { Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export type Tier = { daysBefore: number; refundPercent: number };

const tile =
  "h-11 rounded-xl border-transparent bg-muted px-4 font-semibold shadow-none dark:bg-muted";

/**
 * HTL-10 / FLT-09: refund tiers, each a whole number of days before the stay
 * or flight (unique) and a refund percent. The tier with the most days that
 * still fits applies; later than every tier, there is no refund.
 */
export function TiersEditor({
  tiers,
  onChange,
  before,
  error,
}: {
  tiers: Tier[];
  onChange: (tiers: Tier[]) => void;
  /** "check-in" or "departure". */
  before: string;
  error?: string;
}) {
  function set(i: number, key: keyof Tier, v: string) {
    onChange(tiers.map((t, j) => (j === i ? { ...t, [key]: Number(v) } : t)));
  }

  return (
    <fieldset className="grid gap-3">
      <legend className="mb-1 text-sm font-medium">
        Refund on cancellation
      </legend>
      <p className="-mt-1 text-sm text-muted-foreground">
        The tier with the most days that still fits applies. Later than every
        tier, there is no refund.
      </p>
      {tiers.map((t, i) => (
        <div key={i} className="flex flex-wrap items-center gap-2 text-sm">
          <Input
            aria-label={`Days before ${before}, tier ${i + 1}`}
            type="number"
            min={0}
            value={t.daysBefore}
            onChange={(e) => set(i, "daysBefore", e.target.value)}
            className={`${tile} w-20 tabular-nums`}
          />
          <span>or more days before {before}:</span>
          <Input
            aria-label={`Refund percent, tier ${i + 1}`}
            type="number"
            min={0}
            max={100}
            value={t.refundPercent}
            onChange={(e) => set(i, "refundPercent", e.target.value)}
            className={`${tile} w-20 tabular-nums`}
          />
          <span>% back</span>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="text-destructive"
            aria-label={`Remove tier ${i + 1}`}
            onClick={() => onChange(tiers.filter((_, j) => j !== i))}
          >
            <Trash2 />
          </Button>
        </div>
      ))}
      {error && <p className="text-sm text-destructive">{error}</p>}
      <div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() =>
            onChange([...tiers, { daysBefore: 0, refundPercent: 0 }])
          }
        >
          <Plus /> Add a tier
        </Button>
      </div>
    </fieldset>
  );
}
