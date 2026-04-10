import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(req: NextRequest) {
  const role = req.cookies.get("activeRole")?.value;
  const url = req.nextUrl.pathname;

  if (url.startsWith("/admin") && role !== "SRC_CHAIR") {
    return NextResponse.redirect(new URL("/unauthorized", req.url));
  }
  if (url.startsWith("/reviewer") && role !== "REVIEWER") {
    return NextResponse.redirect(new URL("/unauthorized", req.url));
  }
  if (url.startsWith("/pi") && role !== "PI") {
    return NextResponse.redirect(new URL("/unauthorized", req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/reviewer/:path*", "/pi/:path*"],
};