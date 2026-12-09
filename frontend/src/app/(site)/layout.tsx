import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";

export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    // @container: pages that run edge to edge (the homepage bands) measure
    // the page in cqw. 100vw counts the scrollbar where it takes space
    // (Windows), which made the page scroll sideways by its width.
    <div className="@container flex flex-1 flex-col">
      <SiteHeader />
      <main id="main" className="container-page flex-1 py-10">
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}
