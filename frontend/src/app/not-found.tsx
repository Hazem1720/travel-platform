import Link from "next/link";
import { Compass } from "lucide-react";

import { EmptyState } from "@/components/common/empty-state";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="container-page grid flex-1 place-items-center py-20">
      <EmptyState
        livery
        icon={Compass}
        title="Page not found"
        description="This page does not exist, or you do not have access to it."
        action={
          <Button asChild>
            <Link href="/">Back to home</Link>
          </Button>
        }
      />
    </main>
  );
}
