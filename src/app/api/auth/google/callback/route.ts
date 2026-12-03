import { NextResponse } from "next/server";
import { authCookie, readCookie } from "@/lib/http";
import { safeNextPath } from "@/lib/sanitize";
import { loginWithGoogle } from "@/server/account";
import { googleProfile } from "@/server/google-auth";
import { getLocale } from "@/server/current-user";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const next = safeNextPath(readCookie(request.headers.get("cookie"), "ks_google_next"));
  const fail = (code: string) => {
    const response = NextResponse.redirect(new URL(`/login?error=${code}&next=${encodeURIComponent(next)}`, request.url));
    response.headers.append("Set-Cookie", "ks_google_state=; Path=/; HttpOnly; Max-Age=0");
    response.headers.append("Set-Cookie", "ks_google_next=; Path=/; HttpOnly; Max-Age=0");
    return response;
  };
  const state = url.searchParams.get("state");
  const code = url.searchParams.get("code");
  const expected = readCookie(request.headers.get("cookie"), "ks_google_state");
  if (!state || !code || !expected || state !== expected) return fail("google");
  try {
    const profile = await googleProfile(code);
    const locale = await getLocale();
    const result = await loginWithGoogle(profile, locale);
    const response = NextResponse.redirect(new URL(next, request.url));
    response.headers.append("Set-Cookie", authCookie(result.token));
    response.headers.append("Set-Cookie", "ks_google_state=; Path=/; HttpOnly; Max-Age=0");
    response.headers.append("Set-Cookie", "ks_google_next=; Path=/; HttpOnly; Max-Age=0");
    return response;
  } catch {
    return fail("google");
  }
}
