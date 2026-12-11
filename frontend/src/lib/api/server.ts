// The API client for Server Components, Server Actions and Route Handlers.
//
//   const api = await serverApi();                     // as the logged-in user
//   const { data } = await api.GET("/api/bookings/flights");
//
//   const { data } = await publicApi.GET("/api/posts"); // no cookies at all
//
// serverApi() reads cookies, which makes the page dynamic (SSR on every
// request). Use publicApi on pages that should be static or ISR.
import "server-only";

import createClient from "openapi-fetch";
import { cookies } from "next/headers";

import type { paths } from "./types";

export { unwrap } from "./unwrap";

export const BACKEND_URL = process.env.BACKEND_URL ?? "http://localhost:3000";

/** No session: for public data on static, ISR or dynamic pages. */
export const publicApi = createClient<paths>({ baseUrl: BACKEND_URL });

/** Calls the backend with the visitor's access_token cookie. */
export async function serverApi() {
  const token = (await cookies()).get("access_token")?.value;
  return createClient<paths>({
    baseUrl: BACKEND_URL,
    headers: token ? { cookie: `access_token=${token}` } : {},
    cache: "no-store",
  });
}
