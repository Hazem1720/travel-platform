import { requireUser } from "@/lib/auth/session";

// Travellers only. Everything under here is rendered per request (it reads the
// session). This only shapes navigation; the backend enforces access (GEN-13).
export default async function TravellerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireUser(["user"]);
  return children;
}
