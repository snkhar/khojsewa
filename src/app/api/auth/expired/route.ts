import { clearAuthCookie } from "@/lib/http";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const response = NextResponse.redirect(new URL("/login", request.url));
  response.headers.set("Set-Cookie", clearAuthCookie());
  return response;
}
