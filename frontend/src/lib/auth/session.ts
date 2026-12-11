// Server-side session helpers (Data Access Layer). Each call reads cookies,
// so any page or layout that uses them is rendered dynamically per request.
import "server-only";

import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { serverApi } from "@/lib/api/server";
import type { CurrentUser, Role } from "@/lib/api/types";

import { homeFor } from "./roles";

/** The logged-in user, or null. Deduplicated within one request. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const api = await serverApi();
  const { data, response } = await api.GET("/api/auth/me");
  if (response.ok && data) return data;
  return null;
});

/** The path being rendered (set by src/proxy.ts). */
async function currentPath(): Promise<string> {
  return (await headers()).get("x-pathname") ?? "/";
}

/**
 * The logged-in user, or a redirect. Use at the top of protected layouts and
 * pages. This is a UX guard only: the backend checks every request (GEN-13).
 *
 *   const user = await requireUser();            // any role
 *   const user = await requireUser(["admin"]);   // only these roles
 */
export async function requireUser(roles?: Role[]): Promise<CurrentUser> {
  const user = await getCurrentUser();
  const path = await currentPath();

  if (!user) {
    // The access token may only have expired: the refresh page renews it in
    // the browser (the refresh cookie is only sent to /api/auth) and comes
    // back, or sends the user to the login page.
    redirect(`/session/refresh?next=${encodeURIComponent(path)}`);
  }
  // ACC-07a / ACC-13: a temporary password must be changed first.
  if (user.mustChangePassword && !path.startsWith("/account/password")) {
    redirect("/account/password");
  }
  if (roles && !roles.includes(user.role)) {
    redirect(homeFor(user.role));
  }
  return user;
}
