import { requireUser } from "@/lib/auth/session";

// Airline moderators only. Everything under here is rendered per request (it reads the
// session). This only shapes navigation; the backend enforces access (GEN-13).
export default async function AirlineModeratorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireUser(["airline_moderator"]);
  return children;
}
