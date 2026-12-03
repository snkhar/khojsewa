import { SignJWT, jwtVerify, type JWTPayload } from "jose";

export type TokenPayload = JWTPayload & {
  sub: string;
  role: string;
  tv: number;
  staff: boolean;
};

function key() {
  const value = process.env.AUTH_SECRET;
  if (!value || value.length < 16) {
    throw new Error("AUTH_SECRET is not configured");
  }
  return new TextEncoder().encode(value);
}

export async function signToken(data: { sub: string; role: string; tv: number; staff: boolean }) {
  return new SignJWT({ role: data.role, tv: data.tv, staff: data.staff })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(data.sub)
    .setIssuedAt()
    .setExpirationTime("14d")
    .sign(key());
}

export async function verifyToken(token: string) {
  const { payload } = await jwtVerify(token, key());
  return {
    sub: String(payload.sub),
    role: String(payload.role ?? ""),
    tv: Number(payload.tv ?? 0),
    staff: Boolean(payload.staff),
  };
}
