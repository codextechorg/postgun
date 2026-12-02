import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify } from "jose";

// Optimistic check only: real authorization happens in the data access layer.
const PROTECTED = ["/dashboard", "/connections", "/lists", "/campaigns", "/suppressions", "/billing", "/admin", "/account"];

async function validSession(token: string | undefined) {
  if (!token) return false;
  try {
    await jwtVerify(token, new TextEncoder().encode(process.env.SESSION_SECRET));
    return true;
  } catch {
    return false;
  }
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get("pg_session")?.value;
  const signedIn = await validSession(token);

  if (!signedIn && PROTECTED.some((p) => pathname === p || pathname.startsWith(p + "/"))) {
    const res = NextResponse.redirect(new URL("/login", request.url));
    if (token) res.cookies.delete("pg_session");
    return res;
  }
  if (signedIn && (pathname === "/login" || pathname === "/register")) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|u/|_next/static|_next/image|icon.svg|apple-icon|opengraph-image|robots.txt|sitemap.xml|llms.txt).*)"],
};
