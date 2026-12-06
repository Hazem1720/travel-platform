// How each booking status is shown (flights and hotels share the statuses).
type Variant = "default" | "secondary" | "success" | "warning" | "destructive";

export const BOOKING_STATUS: Record<
  string,
  { label: string; variant: Variant }
> = {
  PendingPayment: { label: "Awaiting payment", variant: "warning" },
  Confirmed: { label: "Confirmed", variant: "success" },
  Completed: { label: "Completed", variant: "secondary" },
  Expired: { label: "Expired", variant: "secondary" },
  Cancelled: { label: "Cancelled", variant: "destructive" },
};

/** True while the 10-minute payment hold is still running (FLT-22). */
export function holdIsActive(expiresAt: string | null | undefined): boolean {
  return !!expiresAt && Date.parse(expiresAt) > Date.now();
}
