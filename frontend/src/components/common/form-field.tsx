import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

/**
 * A labelled input with its validation messages underneath (GEN-02).
 * Pass the messages for this field from ApiError.fieldErrors:
 *   <FormField label="Email" htmlFor="email" errors={fieldErrors.email}>
 *     <Input id="email" name="email" aria-invalid={!!fieldErrors.email} />
 *   </FormField>
 */
export function FormField({
  label,
  htmlFor,
  errors,
  hint,
  className,
  children,
}: {
  label: React.ReactNode;
  htmlFor: string;
  errors?: string[];
  hint?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("grid gap-2", className)}>
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {errors?.length ? (
        <ul
          id={`${htmlFor}-error`}
          className="space-y-0.5 text-sm text-destructive"
        >
          {errors.map((message) => (
            <li key={message}>{message}</li>
          ))}
        </ul>
      ) : null}
      {/* The hint stays when there is an error: it says how to fix it (F43). */}
      {hint ? <p className="text-sm text-muted-foreground">{hint}</p> : null}
    </div>
  );
}
