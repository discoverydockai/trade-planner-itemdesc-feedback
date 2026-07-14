import { NextRequest, NextResponse } from "next/server";
import {
  COOKIE_NAME,
  accessCookieOptions,
  expectedCookieValue,
} from "@/lib/access";

const STATIC_FILE =
  /\.(svg|png|jpe?g|gif|webp|avif|ico|mp4|webm|mov|mjs|js|css|map|woff2?|ttf|otf|txt|xml|json|pdf)$/i;

function isExemptFromGate(pathname: string): boolean {
  return (
    pathname.startsWith("/api/") ||
    // Cross-device QR upload flow: participants open /upload/<sessionId> on
    // their phone, which has no access cookie. The unguessable session id is
    // the protection for these routes.
    pathname.startsWith("/upload/") ||
    pathname === "/favicon.ico" ||
    STATIC_FILE.test(pathname)
  );
}

function withRobotsHeader<T extends NextResponse>(res: T): T {
  res.headers.set("X-Robots-Tag", "noindex, nofollow");
  return res;
}

export async function middleware(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;

  if (isExemptFromGate(pathname)) {
    return withRobotsHeader(NextResponse.next());
  }

  const secret = process.env.ACCESS_KEY;
  if (!secret) {
    // Fail open only in local dev; a forgotten env var on the deployment
    // must not silently expose the site.
    if (process.env.NODE_ENV === "development") {
      return withRobotsHeader(NextResponse.next());
    }
    return withRobotsHeader(NextResponse.rewrite(new URL("/gate", request.url)));
  }

  const expected = await expectedCookieValue(secret);

  // Invite link: grant access, then redirect to the same URL with the key
  // stripped so the secret doesn't linger in the address bar.
  if (searchParams.get("key") === secret) {
    const cleanUrl = request.nextUrl.clone();
    cleanUrl.searchParams.delete("key");
    const res = withRobotsHeader(NextResponse.redirect(cleanUrl));
    res.cookies.set(
      COOKIE_NAME,
      expected,
      accessCookieOptions(request.nextUrl.protocol === "https:"),
    );
    return res;
  }

  if (request.cookies.get(COOKIE_NAME)?.value === expected) {
    if (pathname === "/gate") {
      return withRobotsHeader(NextResponse.redirect(new URL("/", request.url)));
    }
    return withRobotsHeader(NextResponse.next());
  }

  // Rewrite (not redirect) so the requested URL stays in the address bar;
  // after a successful gate submit the page just reloads in place.
  return withRobotsHeader(NextResponse.rewrite(new URL("/gate", request.url)));
}

export const config = {
  matcher: ["/((?!_next/).*)"],
};
