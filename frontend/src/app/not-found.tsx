import { NotFoundPanel } from "@/components/common/not-found-panel";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";

// Unknown addresses. This page sits above the (site) layout, so it brings the
// site's header and footer itself; without them a wrong link was a dead end
// with one way out (GEN-15). notFound() inside the site uses
// app/(site)/not-found.tsx instead, which the (site) layout already frames.
export default function NotFound() {
  return (
    <div className="@container flex flex-1 flex-col">
      <SiteHeader />
      <main id="main" className="container-page flex flex-1 flex-col py-10">
        <NotFoundPanel />
      </main>
      <SiteFooter />
    </div>
  );
}
