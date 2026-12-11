import type { Role } from "@/lib/api/types";

export const ROLES = {
  USER: "user",
  ADMIN: "admin",
  AIRLINE_MODERATOR: "airline_moderator",
  HOTEL_MODERATOR: "hotel_moderator",
} as const satisfies Record<string, Role>;

/** Where each role lands after login (ACC-04). */
export function homeFor(role: Role): string {
  switch (role) {
    case "admin":
      return "/admin";
    case "airline_moderator":
      return "/moderator/airline";
    case "hotel_moderator":
      return "/moderator/hotel";
    default:
      return "/";
  }
}

export const ROLE_LABELS: Record<Role, string> = {
  user: "Traveller",
  admin: "Admin",
  airline_moderator: "Airline moderator",
  hotel_moderator: "Hotel moderator",
};

/**
 * Only same-site paths are allowed as a return address after login, so a
 * crafted ?next=https://evil.example link cannot redirect users away.
 */
export function safeNext(next: string | null | undefined): string | null {
  if (!next || !next.startsWith("/") || next.startsWith("//")) return null;
  if (next.startsWith("/login") || next.startsWith("/session")) return null;
  return next;
}
