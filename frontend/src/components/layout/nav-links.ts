import type { Role } from "@/lib/api/types";

export type NavLink = { href: string; label: string };

/** Main navigation per role (GEN-14). Guests see the traveller links. */
export function mainNav(role: Role | null): NavLink[] {
  switch (role) {
    case "admin":
      return [
        { href: "/admin", label: "Dashboard" },
        { href: "/admin/users", label: "Users" },
        { href: "/admin/bookings", label: "Bookings" },
        { href: "/admin/reports", label: "Reports" },
      ];
    case "airline_moderator":
      return [
        { href: "/moderator/airline", label: "My airline" },
        { href: "/moderator/airline/flights", label: "Flights" },
        { href: "/moderator/airline/bookings", label: "Bookings" },
      ];
    case "hotel_moderator":
      return [
        { href: "/moderator/hotel", label: "My hotel" },
        { href: "/moderator/hotel/rooms", label: "Rooms" },
        { href: "/moderator/hotel/bookings", label: "Reservations" },
      ];
    default:
      return [
        { href: "/flights", label: "Flights" },
        { href: "/hotels", label: "Hotels" },
        { href: "/itineraries", label: "Itineraries" },
        { href: "/blog", label: "Blog" },
      ];
  }
}

/** The user menu (top right) for a logged-in traveller. */
export const ACCOUNT_LINKS: NavLink[] = [
  { href: "/bookings", label: "My bookings" },
  { href: "/my/itineraries", label: "My itineraries" },
  { href: "/my/posts", label: "My posts" },
  { href: "/notifications", label: "Notifications" },
  { href: "/account", label: "Profile" },
];
