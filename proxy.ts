import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, isValidToken } from "@/lib/session";

// Optimistic gate only: requireSession() in pages and server actions is the real check.
export function proxy(request: NextRequest) {
  if (
    request.nextUrl.pathname === "/unlock" ||
    isValidToken(request.cookies.get(SESSION_COOKIE)?.value)
  ) {
    return NextResponse.next();
  }
  return NextResponse.redirect(new URL("/unlock", request.url));
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
