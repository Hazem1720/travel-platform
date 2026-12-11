import { requireUser } from "@/lib/auth/session";

// Any logged-in role. Everything under here is rendered per request (it reads the
// session). This only shapes navigation; the backend enforces access (GEN-13).
export default async function SignedInLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireUser();
  return children;
}
