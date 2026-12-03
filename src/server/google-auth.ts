import { createRemoteJWKSet, jwtVerify } from "jose";
import { AppError } from "@/lib/errors";

const keys = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));

export function googleConfigured() {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET && process.env.GOOGLE_REDIRECT_URI);
}

export function googleStartUrl(state: string) {
  if (!googleConfigured()) throw new AppError(503, "Google sign-in is not configured", "SERVER");
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.searchParams.set("client_id", process.env.GOOGLE_CLIENT_ID || "");
  url.searchParams.set("redirect_uri", process.env.GOOGLE_REDIRECT_URI || "");
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "openid email profile");
  url.searchParams.set("state", state);
  url.searchParams.set("prompt", "select_account");
  return url.toString();
}

export async function googleProfile(code: string) {
  if (!googleConfigured()) throw new AppError(503, "Google sign-in is not configured", "SERVER");
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID || "",
      client_secret: process.env.GOOGLE_CLIENT_SECRET || "",
      redirect_uri: process.env.GOOGLE_REDIRECT_URI || "",
      grant_type: "authorization_code",
    }),
  });
  const body = await response.json().catch(() => null) as { id_token?: string } | null;
  if (!response.ok || !body?.id_token) throw new AppError(401, "Google sign-in was rejected", "UNAUTHORIZED");
  const verified = await jwtVerify(body.id_token, keys, {
    issuer: ["https://accounts.google.com", "accounts.google.com"],
    audience: process.env.GOOGLE_CLIENT_ID,
  }).catch(() => null);
  if (!verified) throw new AppError(401, "Google sign-in was rejected", "UNAUTHORIZED");
  const email = String(verified.payload.email || "").toLowerCase();
  const sub = String(verified.payload.sub || "");
  const verifiedEmail = verified.payload.email_verified === true || verified.payload.email_verified === "true";
  if (!email || !sub || !verifiedEmail) throw new AppError(401, "Google did not provide a verified email", "UNAUTHORIZED");
  return { sub, email, name: String(verified.payload.name || email.split("@")[0] || "KhojSewa user") };
}
