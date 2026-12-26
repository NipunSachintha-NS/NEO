import { NextResponse, type NextRequest } from "next/server";
import { BACKEND_URL } from "@/lib/backendUrl";

// Every other page requires login, so new tool pages are protected by default.
const PUBLIC_PATHS = new Set(["/", "/forgot-password", "/premium", "/privacy", "/terms"]);
const AUTH_PATHS = new Set(["/login", "/signup"]);

async function isLoggedIn(request: NextRequest): Promise<boolean> {
  const session = request.cookies.get("neo_session");
  if (!session) return false;
  try {
    const res = await fetch(`${BACKEND_URL}/auth/me`, {
      headers: { cookie: `neo_session=${session.value}` },
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (PUBLIC_PATHS.has(pathname)) return NextResponse.next();

  const loggedIn = await isLoggedIn(request);
  if (AUTH_PATHS.has(pathname)) {
    return loggedIn ? NextResponse.redirect(new URL("/", request.url)) : NextResponse.next();
  }
  if (loggedIn) return NextResponse.next();

  const loginUrl = new URL("/login", request.url);
  loginUrl.searchParams.set("next", pathname + search);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: ["/((?!api/|_next/|.*\\.(?:ico|svg|png|jpg|jpeg|webp)$).*)"],
};
