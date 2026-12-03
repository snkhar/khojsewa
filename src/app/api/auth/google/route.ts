import { randomBytes } from "crypto";
import { NextResponse } from "next/server";
import { googleConfigured, googleStartUrl } from "@/server/google-auth";
import { safeNextPath } from "@/lib/sanitize";

export async function GET(request: Request) {
  const next = safeNextPath(new URL(request.url).searchParams.get("next"));
  if (!googleConfigured()) {
    return NextResponse.redirect(new URL(`/login?error=google_config&next=${encodeURIComponent(next)}`, request.url));
  }
  const state = randomBytes(24).toString("hex");
  const response = NextResponse.redirect(googleStartUrl(state));
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  response.headers.append("Set-Cookie", `ks_google_state=${state}; Path=/; HttpOnly; SameSite=Lax; Max-Age=600${secure}`);
  response.headers.append("Set-Cookie", `ks_google_next=${encodeURIComponent(next)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=600${secure}`);
  return response;
}
