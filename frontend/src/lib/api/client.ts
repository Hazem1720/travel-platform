// The API client for Client Components (browser).
//
//   import { api, unwrap } from "@/lib/api/client";
//   const { data, error } = await api.GET("/api/flights/{id}", {
//     params: { path: { id } },
//   });
//   // or: const flight = await unwrap(api.GET(...)) - throws ApiError
//
// Paths, params, bodies and responses are typed from the backend's Swagger.
// Requests go to /api on this app (same origin) and Next.js forwards them to
// the backend, so the httpOnly auth cookies are sent automatically. Tokens are
// never read or stored by JavaScript (ACC-19).
import createClient from "openapi-fetch";

import type { paths } from "./types";

export { unwrap } from "./unwrap";
export { ApiError, errorMessage } from "./errors";

/** Fired on window when the session is gone (refresh failed). */
export const SESSION_EXPIRED_EVENT = "session-expired";

// Routes where a 401 is an answer, not an expired session.
const NO_REFRESH = new Set([
  "/api/auth/login",
  "/api/auth/register",
  "/api/auth/refresh",
  "/api/auth/logout",
  "/api/auth/me",
]);

let refreshing: Promise<boolean> | null = null;

/**
 * Renews the 15-minute access token with the refresh cookie (ACC-06).
 * Concurrent callers share one request, because the refresh token rotates
 * and a second parallel refresh would be rejected.
 */
export function refreshSession(): Promise<boolean> {
  refreshing ??= fetch("/api/auth/refresh", { method: "POST" })
    .then((res) => res.ok)
    .catch(() => false)
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

async function fetchWithRefresh(request: Request): Promise<Response> {
  const retry = request.clone();
  const response = await fetch(request);
  if (response.status !== 401) return response;
  if (NO_REFRESH.has(new URL(request.url).pathname)) return response;

  if (await refreshSession()) return fetch(retry);

  // Not logged in, or idle for 30 minutes: the SessionProvider sends the
  // user to the login page and back here afterwards (ACC-06, ACC-10).
  window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
  return response;
}

export const api = createClient<paths>({
  baseUrl: "",
  fetch: fetchWithRefresh,
});
