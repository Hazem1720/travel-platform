import { Logo } from "@/components/layout/logo";

// Login, sign-up and password pages: no site menu. A teal livery panel on
// the left (on top on phones), the form on a paper ticket on the right.
export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="grid flex-1 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
      <aside className="relative overflow-hidden chrome-scope px-6 pt-8 pb-24 sm:px-10 lg:px-14 lg:pt-12 lg:pb-14">
        {/* The three livery stripes sweep across the panel. */}
        <div aria-hidden className="pointer-events-none absolute inset-0">
          {["bg-livery-1", "bg-livery-2", "bg-livery-3"].map((c, i) => (
            <i
              key={c}
              className={`absolute -inset-x-[20%] bottom-(--b) block h-6 -rotate-[9deg] animate-stripe-in motion-reduce:animate-none lg:bottom-(--lb) lg:h-11 ${c}`}
              style={{
                ["--b" as string]: `${8 + (2 - i) * 28}px`,
                ["--lb" as string]: `${40 + (2 - i) * 46}px`,
                animationDelay: `${150 + i * 110}ms`,
              }}
            />
          ))}
        </div>
        <div className="relative flex h-full flex-col gap-8">
          <Logo />
          <div className="hidden lg:mt-auto lg:mb-40 lg:block">
            <p className="font-heading text-[clamp(2rem,3.4vw,3.2rem)] leading-[1.04] font-extrabold tracking-[-0.02em]">
              Your trip starts
              <br />
              <span className="text-accent">at the gate.</span>
            </p>
            <p className="mt-4 max-w-sm text-lg text-muted-foreground">
              Flights, hotel rooms and a day-by-day plan with a budget, all in
              one account.
            </p>
          </div>
        </div>
      </aside>
      <main className="grid place-items-center px-4 pt-8 pb-12 sm:px-8 lg:py-16">
        <div className="w-full max-w-md">{children}</div>
      </main>
    </div>
  );
}
