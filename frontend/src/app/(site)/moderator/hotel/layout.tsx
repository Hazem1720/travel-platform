import { requireUser } from "@/lib/auth/session";

// Hotel moderators only. Everything under here is rendered per request (it reads the
// session). This only shapes navigation; the backend enforces access (GEN-13).
export default async function HotelModeratorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireUser(["hotel_moderator"]);
  return children;
}
