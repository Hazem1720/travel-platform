import { cn } from "@/lib/utils";

/**
 * A native <select> styled like <Input>. Works in plain HTML forms (no
 * JavaScript needed) and gives the phone's own picker on mobile (GEN-17).
 */
export function NativeSelect({
  className,
  ...props
}: React.ComponentProps<"select">) {
  return (
    <select
      data-slot="native-select"
      className={cn(
        "h-11 w-full min-w-0 rounded-xl border border-transparent bg-muted px-4 py-1 text-base font-medium shadow-none transition-[color,box-shadow] outline-none disabled:cursor-not-allowed disabled:opacity-50 md:text-[15px] dark:bg-muted",
        "focus-visible:border-ring focus-visible:bg-card focus-visible:ring-[3px] focus-visible:ring-ring/30",
        "aria-invalid:border-destructive aria-invalid:ring-destructive/20",
        "[&>option]:bg-background [&>option]:text-foreground",
        className,
      )}
      {...props}
    />
  );
}
