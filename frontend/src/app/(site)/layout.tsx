import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";

export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    // @container: pages that run edge to edge (the homepage bands) measure
    // the page in cqw. 100vw counts the scrollbar where it takes space
    // (Windows), which made the page scroll sideways by its width.
    <div className="@container flex flex-1 flex-col">
      {/* GEN-14: keyboard and screen-reader users jump past the header. */}
      <a
        href="#main"
        className="sr-only z-50 rounded-xl bg-accent px-4 py-3 text-sm font-bold text-accent-foreground shadow-lg focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <SiteHeader />
      <main
        id="main"
        tabIndex={-1}
        className="container-page flex-1 py-10 outline-none"
      >
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}
