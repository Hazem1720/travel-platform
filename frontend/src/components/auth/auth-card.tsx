/**
 * The card for login, sign-up and password pages, drawn as a paper ticket:
 * livery cap, a wide headline and a perforated footer. It does not fade in:
 * it holds the page title, and a fade would hide it until JavaScript loads
 * (DESIGN.md, Page header).
 */
export function AuthCard({
  title,
  description,
  footer,
  children,
}: {
  title: string;
  description?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="w-full">
      <div className="relative overflow-hidden rounded-[22px] border bg-card text-card-foreground shadow-[0_30px_50px_-34px_color-mix(in_oklch,var(--shadow-ink),transparent_35%)]">
        <div aria-hidden className="h-2.5 livery-band" />
        <div className="px-6 pt-7 pb-6 sm:px-8">
          <h1 className="text-[1.6rem] leading-tight font-extrabold">
            {title}
          </h1>
          {description && (
            <p className="mt-2 text-muted-foreground">{description}</p>
          )}
          <div className="mt-7">{children}</div>
        </div>
        {footer && (
          <div className="border-t-2 border-dashed px-6 py-4 text-center text-sm text-muted-foreground sm:px-8">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
