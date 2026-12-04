import type { Metadata } from "next";

import { PageHeader } from "@/components/common/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ROLE_LABELS } from "@/lib/auth/roles";
import { requireUser } from "@/lib/auth/session";

// Rendering: Dynamic SSR (session). Reference for a protected server page:
// the user comes from GET /api/auth/me on the server with the visitor's
// cookie. TODO(ACC-09, ACC-12): edit form and account deactivation.
export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage() {
  const user = await requireUser();

  const rows: [string, React.ReactNode][] = [
    ["Name", user.name],
    ["Email", user.email],
    ["Phone", user.phone || "Not set"],
    ["Preferred currency", user.preferredCurrency],
    [
      "Email verified",
      user.emailVerified ? (
        <Badge variant="success">Verified</Badge>
      ) : (
        <Badge variant="warning">Not verified</Badge>
      ),
    ],
  ];

  return (
    <>
      <PageHeader title="Profile" description="Your account details." />
      <Card className="max-w-2xl">
        <CardHeader className="flex items-center justify-between">
          <CardTitle>{user.name}</CardTitle>
          <Badge variant="secondary">{ROLE_LABELS[user.role]}</Badge>
        </CardHeader>
        <CardContent>
          <dl className="divide-y">
            {rows.map(([label, value]) => (
              <div key={label} className="grid grid-cols-3 gap-4 py-3 text-sm">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="col-span-2">{value}</dd>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>
    </>
  );
}
