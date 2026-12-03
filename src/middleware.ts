import { NextResponse, type NextRequest } from "next/server";
import { verifyToken } from "@/lib/auth-token";

function withCors(response: NextResponse) {
  response.headers.set("Access-Control-Allow-Origin", "*");
  response.headers.set("Access-Control-Allow-Headers", "Content-Type, Authorization");
  response.headers.set("Access-Control-Allow-Methods", "GET,POST,PATCH,DELETE,OPTIONS");
  return response;
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname.startsWith("/api")) {
    if (request.method === "OPTIONS") return withCors(new NextResponse(null, { status: 204 }));
    const response = withCors(NextResponse.next());
    const cacheable = request.method === "GET" && (pathname === "/api/categories" || pathname === "/api/locations");
    response.headers.set("Cache-Control", cacheable ? "public, max-age=60" : "private, no-store");
    return response;
  }
  const needsAuth = pathname.startsWith("/dashboard") || pathname.startsWith("/admin");
  if (!needsAuth) return NextResponse.next();
  const token = request.cookies.get("ks_session")?.value;
  if (!token) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }
  try {
    const payload = await verifyToken(token);
    if (pathname.startsWith("/admin") && !payload.staff) return NextResponse.redirect(new URL("/", request.url));
    const response = NextResponse.next();
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  } catch {
    const url = request.nextUrl.clone();
    url.pathname = "/api/auth/expired";
    return NextResponse.redirect(url);
  }
}

export const config = { matcher: ["/dashboard/:path*", "/admin/:path*", "/api/:path*"] };
