import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Flip to false (and push) to reopen the entire SickleSight website instantly.
const SITE_CLOSED = true;

export function proxy(request: NextRequest) {
  if (!SITE_CLOSED) {
    return NextResponse.next();
  }

  const { pathname } = request.nextUrl;
  if (
    pathname === "/closed" ||
    pathname.startsWith("/api/") ||
    pathname.startsWith("/_next/") ||
    pathname.startsWith("/product/") ||
    pathname.startsWith("/samples/") ||
    /\.(?:svg|png|jpe?g|webp|gif|ico|woff2?|mp4|json|txt|xml)$/i.test(pathname)
  ) {
    return NextResponse.next();
  }

  const url = request.nextUrl.clone();
  url.pathname = "/closed";
  return NextResponse.rewrite(url);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
