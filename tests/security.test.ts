import { describe, expect, it } from "vitest";
import { AppError } from "@/lib/errors";
import { assertSameOrigin } from "@/lib/http";
import { assertFileCount, detectMedia, uploadPathFromUrl } from "@/lib/uploads";
import { rateLimit } from "@/lib/rate-limit";
import { loginUser } from "@/server/account";
import { requestPasswordReset, resetPassword } from "@/server/password-reset";
import { prisma } from "@/lib/prisma";

describe("security controls", () => {
  it("rejects unsafe uploads, paths, and cross-site cookie requests", () => {
    expect(detectMedia(Buffer.from("<svg xmlns='http://www.w3.org/2000/svg'><script>alert(1)</script></svg>"))).toBeNull();
    expect(uploadPathFromUrl("/uploads/../.env")).toBeNull();
    expect(uploadPathFromUrl("/uploads/2026/12/photo.jpg")).toContain("uploads");
    expect(() => assertFileCount(9)).toThrow(AppError);
    const cross = new Request("http://localhost:3000/api/auth/login", { method: "POST", headers: { origin: "https://evil.example", host: "localhost:3000" } });
    expect(() => assertSameOrigin(cross)).toThrow(AppError);
  });

  it("rate limits repeated attempts and hides unknown logins", async () => {
    const key = `test-login-${Date.now()}`;
    expect(await rateLimit(key, 2, 60_000)).toBe(true);
    expect(await rateLimit(key, 2, 60_000)).toBe(true);
    expect(await rateLimit(key, 2, 60_000)).toBe(false);
    await expect(loginUser({ email: "missing-person@khojsewa.local", password: "WrongPass1" })).rejects.toMatchObject({ message: "Email or password is incorrect" });
    await prisma.rateBucket.deleteMany({ where: { key } });
  });

  it("expires and refuses reused password reset tokens", async () => {
    const email = `reset-${Date.now()}@example.com`;
    const role = await prisma.role.findUniqueOrThrow({ where: { key: "user" } });
    const user = await prisma.user.create({
      data: { name: "Reset User", email, passwordHash: "hash", roleId: role.id, profile: { create: {} } },
    });
    const issued = await requestPasswordReset(email);
    const token = issued.devLink?.split("token=")[1] || "";
    expect(token).toHaveLength(64);
    await expect(resetPassword(token, "short")).rejects.toBeInstanceOf(AppError);
    const row = await prisma.passwordReset.findFirstOrThrow({ where: { userId: user.id, usedAt: null } });
    await prisma.passwordReset.update({ where: { id: row.id }, data: { expiresAt: new Date(Date.now() - 1000) } });
    await expect(resetPassword(token, "Newpass123")).rejects.toMatchObject({ message: "This reset link is invalid or expired" });
    await prisma.passwordReset.update({ where: { id: row.id }, data: { expiresAt: new Date(Date.now() + 60_000), usedAt: null } });
    await resetPassword(token, "Newpass123");
    await expect(resetPassword(token, "Newpass123")).rejects.toMatchObject({ message: "This reset link is invalid or expired" });
    const fresh = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
    expect(fresh.tokenVersion).toBe(1);
    expect(fresh.passwordHash).not.toBe("hash");
    await prisma.user.delete({ where: { id: user.id } });
  });
});
