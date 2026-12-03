import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import { verifyToken } from "@/lib/auth-token";
import { toSessionUser } from "@/server/access";
import type { SessionUser } from "@/lib/types";

export function ok(data: unknown, status = 200) {
  return NextResponse.json(data, { status });
}

export function fail(error: unknown) {
  if (error instanceof AppError) {
    return NextResponse.json({ error: error.message, code: error.code }, { status: error.status });
  }
  console.error(error);
  return NextResponse.json({ error: "Unexpected server error", code: "SERVER" }, { status: 500 });
}

export async function readJson(req: Request) {
  try {
    return await req.json();
  } catch {
    throw new AppError(400, "Invalid JSON", "VALIDATION");
  }
}

export function assertSameOrigin(req: Request) {
  const auth = req.headers.get("authorization");
  if (auth?.startsWith("Bearer ")) return;
  const host = req.headers.get("host");
  if (!host) throw new AppError(403, "Cross-site request blocked", "FORBIDDEN");
  const origin = req.headers.get("origin");
  if (origin) {
    if (new URL(origin).host !== host) throw new AppError(403, "Cross-site request blocked", "FORBIDDEN");
    return;
  }
  const referer = req.headers.get("referer");
  if (referer && new URL(referer).host !== host) throw new AppError(403, "Cross-site request blocked", "FORBIDDEN");
  // Native apps do not send Origin. Browsers do on POST, and the session cookie is SameSite=Lax.
}

export function readCookie(header: string | null, name: string) {
  if (!header) return null;
  const parts = header.split(";").map((part) => part.trim());
  const found = parts.find((part) => part.startsWith(`${name}=`));
  return found ? decodeURIComponent(found.slice(name.length + 1)) : null;
}

export function authCookie(token: string) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `ks_session=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${60 * 60 * 24 * 14}${secure}`;
}

export function clearAuthCookie() {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `ks_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`;
}

export async function actorFrom(req: Request): Promise<SessionUser | null> {
  const header = req.headers.get("authorization");
  const token = header?.startsWith("Bearer ")
    ? header.slice(7)
    : readCookie(req.headers.get("cookie"), "ks_session");
  if (!token) return null;
  try {
    const payload = await verifyToken(token);
    const user = await prisma.user.findFirst({
      where: { id: payload.sub, deletedAt: null, status: "ACTIVE" },
      include: { role: { include: { permissions: { include: { permission: true } } } } },
    });
    if (!user || user.tokenVersion !== payload.tv) return null;
    return toSessionUser(user);
  } catch {
    return null;
  }
}

export async function requireActor(req: Request) {
  const user = await actorFrom(req);
  if (!user) throw new AppError(401, "Sign in required", "UNAUTHORIZED");
  return user;
}
