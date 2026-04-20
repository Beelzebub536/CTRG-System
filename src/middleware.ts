import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { auth } from "./lib/auth";

function hasSessionCookie(req: NextRequest): boolean {
  const names = [
    "better-auth.session_token",
    "__Secure-better-auth.session_token",
  ];
  return names.some((n) => {
    const c = req.cookies.get(n);
    return !!c?.value;
  });
}

export async function middleware(req: NextRequest) {
  const role = req.cookies.get("activeRole")?.value;
  const url = req.nextUrl.pathname;

  if (!hasSessionCookie(req)) {
    const signIn = new URL("/sign-in", req.url);
    signIn.searchParams.set(
      "callbackUrl",
      `${url}${req.nextUrl.search}`,
    );
    return NextResponse.redirect(signIn);
  }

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
