import { Construction } from "lucide-react";

import { EmptyState } from "./empty-state";
import { PageHeader } from "./page-header";

/**
 * Placeholder for a page nobody has built yet. Replace the whole page when
 * you start on it; keep the rendering strategy noted at the top of the file.
 */
export function ComingSoon({
  title,
  requirements,
}: {
  title: string;
  requirements: string;
}) {
  return (
    <>
      <PageHeader title={title} />
      <EmptyState
        icon={Construction}
        title="This page is not built yet"
        description={`Requirements: ${requirements}`}
      />
    </>
  );
}
