import { Logo } from "@/components/layout/logo";

// Login, sign-up and password pages: a centred card without the site menu.
export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <main className="relative grid flex-1 place-items-center overflow-hidden px-4 py-12">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,var(--color-secondary),transparent_60%)]"
      />
      <div className="flex w-full max-w-md flex-col items-center gap-8">
        <Logo />
        {children}
      </div>
    </main>
  );
}
