import { formatCents } from "@/lib/money";
import { cn } from "@/lib/utils";

/**
 * A booking price, payment or refund in the platform currency (PAY-04).
 * <Price cents={20000} /> shows "$200.00". tabular-nums gives every digit the
 * same width, so prices in a list or table line up.
 */
export function Price({
  cents,
  className,
}: {
  cents: number;
  className?: string;
}) {
  return (
    <span className={cn("tabular-nums", className)}>{formatCents(cents)}</span>
  );
}
