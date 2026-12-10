import { NotFoundPanel } from "@/components/common/not-found-panel";

// notFound() inside the site (a hotel, trip or story that does not exist).
// The (site) layout around it already draws the header and footer.
export default function SiteNotFound() {
  return <NotFoundPanel />;
}
