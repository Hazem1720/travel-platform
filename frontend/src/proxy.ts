import { NextResponse, type NextRequest } from "next/server";

// Pages that need a session. Checked optimistically here (is there an
// access_token cookie at all?) to avoid rendering a page only to redirect;
// the real checks are requireUser() on the server and the backend itself.
const PROTECTED = [
  "/account",
  "/bookings",
  "/notifications",
  "/admin",
  "/moderator",
  "/my",
];

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  const isProtected = PROTECTED.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`),
  );
  if (isProtected && !request.cookies.has("access_token")) {
    // The access cookie expires after 15 minutes; the refresh page tries the
    // refresh cookie before falling back to the login page.
    const url = request.nextUrl.clone();
    url.pathname = "/session/refresh";
    url.search = `?next=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(url);
  }

  // Lets Server Components know the current path (for ?next= redirects).
  const headers = new Headers(request.headers);
  headers.set("x-pathname", pathname + search);
  return NextResponse.next({ request: { headers } });
}

export const config = {
  // Not for /api (forwarded to the backend untouched, so uploads are not
  // buffered here), Next.js internals or static files.
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\.[\\w]+$).*)"],
};
