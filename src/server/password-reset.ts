import { createHash, randomBytes } from "crypto";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import { hashPassword } from "@/lib/passwords";
import { rateLimit } from "@/lib/rate-limit";
import { notify } from "@/server/notify";
import { readEmailConfig } from "@/server/notify-store";
import { sendEmail } from "@/server/notify-delivery";

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function siteOrigin() {
  return (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
}

export async function requestPasswordReset(email: string) {
  const normalized = email.trim().toLowerCase();
  if (!(await rateLimit(`reset-email:${normalized}`, 5, 60 * 60 * 1000))) return { ok: true as const };
  const user = await prisma.user.findFirst({
    where: { email: normalized, deletedAt: null, status: "ACTIVE" },
    select: { id: true, name: true, email: true },
  });
  if (!user?.email) return { ok: true as const };
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + 30 * 60 * 1000);
  await prisma.$transaction([
    prisma.passwordReset.updateMany({ where: { userId: user.id, usedAt: null }, data: { usedAt: new Date() } }),
    prisma.passwordReset.create({ data: { userId: user.id, tokenHash: hashToken(token), expiresAt } }),
  ]);
  await notify(user.id, {
    type: "account_security",
    titleKey: "notify.reset.title",
    bodyKey: "notify.reset.body",
    vars: { name: user.name },
    link: "/forgot",
  }, { channels: { inApp: true, email: false, sms: false } });
  const emailConfig = await readEmailConfig();
  const path = `/reset?token=${token}`;
  if (emailConfig.enabled) {
    const url = `${siteOrigin()}${path}`;
    try {
      await sendEmail(emailConfig, {
        to: user.email,
        subject: "Reset your KhojSewa password",
        text: `Use this link within 30 minutes to choose a new password: ${url}`,
        html: `<p>Use this link within 30 minutes to choose a new password.</p><p><a href="${url}">Reset password</a></p>`,
      });
    } catch {
      console.error("password reset email failed");
    }
  }
  const devLink = (process.env.NODE_ENV === "development" || process.env.NODE_ENV === "test") && !emailConfig.enabled ? path : undefined;
  return { ok: true as const, devLink };
}

export async function resetPassword(token: string, password: string) {
  if (!/^[a-f0-9]{64}$/.test(token)) throw new AppError(400, "This reset link is invalid or expired", "VALIDATION");
  if (!/^(?=.*[A-Za-z])(?=.*\d).{8,72}$/.test(password)) throw new AppError(422, "Some fields are invalid. Check the required information.", "VALIDATION");
  const row = await prisma.passwordReset.findUnique({ where: { tokenHash: hashToken(token) }, include: { user: { select: { name: true } } } });
  if (!row || row.usedAt || row.expiresAt.getTime() < Date.now()) {
    throw new AppError(400, "This reset link is invalid or expired", "VALIDATION");
  }
  const claimed = await prisma.passwordReset.updateMany({ where: { id: row.id, usedAt: null }, data: { usedAt: new Date() } });
  if (!claimed.count) throw new AppError(400, "This reset link is invalid or expired", "VALIDATION");
  await prisma.user.update({
    where: { id: row.userId },
    data: { passwordHash: await hashPassword(password), tokenVersion: { increment: 1 } },
  });
  await notify(row.userId, {
    type: "account_security",
    titleKey: "notify.security.title",
    bodyKey: "notify.security.body",
    vars: { name: row.user.name },
    link: "/login",
  }, { channels: { inApp: true, email: false, sms: false } });
  return { ok: true };
}
