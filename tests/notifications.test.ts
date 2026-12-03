import { afterAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import { toSessionUser } from "@/server/access";
import { registerUser } from "@/server/account";
import { notify } from "@/server/notify";
import { saveEmailConfig, savePrefs } from "@/server/notify-store";
import { assertTemplate, fillTemplate, smsParts } from "@/server/notify-templates";
import { DeliveryError, normalizePhone, setMailTransportForTests } from "@/server/notify-delivery";
import { encryptSecret, decryptSecret } from "@/server/notify-secret";
import { processDueJobs, retryJob } from "@/server/notify-jobs";

const stamp = Date.now();

async function session(email: string) {
  const user = await prisma.user.findUniqueOrThrow({
    where: { email },
    include: { role: { include: { permissions: { include: { permission: true } } } } },
  });
  return toSessionUser(user);
}

describe("notification delivery", () => {
  afterAll(async () => {
    setMailTransportForTests(null);
    const admin = await session("admin@khojsewa.local");
    await saveEmailConfig(admin, { enabled: false, clearPassword: true, host: "", fromEmail: "" });
    await prisma.notificationJob.deleteMany({ where: { recipient: { contains: `note-${stamp}` } } });
  });

  it("encrypts secrets and keeps them out of the public settings", async () => {
    const stored = encryptSecret("smtp-secret-value");
    expect(stored.includes("smtp-secret-value")).toBe(false);
    expect(decryptSecret(stored)).toBe("smtp-secret-value");
    const admin = await session("admin@khojsewa.local");
    const member = await registerUser({ name: "Note User", email: `note-${stamp}@example.com`, phone: "9801400001", password: "Secret123", confirmPassword: "Secret123" }, "en");
    await expect(saveEmailConfig(await session(member.user.email), { enabled: true, host: "smtp.example.com", port: 587, fromEmail: "news@example.com", password: "secret" })).rejects.toBeInstanceOf(AppError);
    const saved = await saveEmailConfig(admin, { enabled: true, host: "smtp.example.com", port: 587, username: "mailer", fromEmail: "news@example.com", fromName: "KhojSewa", encryption: "starttls", password: "secret-pass" });
    expect(saved.passwordSet).toBe(true);
    expect(JSON.stringify(saved).includes("secret-pass")).toBe(false);
    const row = await prisma.notificationProviderSetting.findUniqueOrThrow({ where: { kind: "email" } });
    expect(row.config.includes("secret-pass")).toBe(false);
  });

  it("rejects unknown template variables and escapes content", () => {
    expect(() => assertTemplate({ event: "property.approved", channel: "email", locale: "en", subject: "Hi", body: "Hello {{password}}", enabled: true })).toThrow(AppError);
    expect(fillTemplate("Hello {{user_name}}", { user_name: "<b>Sita</b>" }, "html")).toBe("Hello &lt;b&gt;Sita&lt;/b&gt;");
    expect(fillTemplate("Hello {{missing}}", {}, "text")).toBeNull();
    expect(smsParts("नमस्ते")).toMatchObject({ unicode: true, segments: 1 });
    expect(normalizePhone("9801400001", "977")).toBe("+9779801400001");
  });

  it("logs a failed SMTP attempt and retries only temporary errors", async () => {
    const admin = await session("admin@khojsewa.local");
    const user = await session(`note-${stamp}@example.com`);
    await savePrefs(admin, [{ event: "account.security", inApp: true, email: true, sms: false }]);
    setMailTransportForTests(async () => { throw new DeliveryError("Invalid login", false); });
    await notify(user.id, { type: "account_security", titleKey: "notify.security.title", bodyKey: "notify.security.body", vars: { name: "Note User" }, link: "/dashboard/settings" });
    await processDueJobs();
    const failed = await prisma.notificationJob.findFirst({ where: { userId: user.id, event: "account.security", channel: "email" }, orderBy: { createdAt: "desc" } });
    expect(failed?.status).toBe("FAILED");
    const log = await prisma.notificationDeliveryLog.findFirst({ where: { jobId: failed?.id, status: "FAILED" } });
    expect(log?.error).toContain("Invalid login");
    setMailTransportForTests(async () => { throw new DeliveryError("timeout", true); });
    const retried = await retryJob(failed!.id);
    expect(retried?.status).toBe("QUEUED");
    await processDueJobs();
    const waiting = await prisma.notificationJob.findUniqueOrThrow({ where: { id: failed!.id } });
    expect(waiting.status).toBe("QUEUED");
    expect(waiting.nextRunAt.getTime()).toBeGreaterThan(Date.now());
    await savePrefs(admin, [{ event: "account.security", inApp: true, email: false, sms: false }]);
    const before = await prisma.notificationJob.count({ where: { userId: user.id, event: "account.security" } });
    await notify(user.id, { type: "account_security", titleKey: "notify.security.title", bodyKey: "notify.security.body", vars: { name: "Note User" }, link: "/dashboard/settings" });
    const after = await prisma.notificationJob.count({ where: { userId: user.id, event: "account.security" } });
    expect(after).toBe(before);
    const stranger = await prisma.notification.count({ where: { userId: user.id, type: "account_security" } });
    const other = await prisma.notification.count({ where: { userId: admin.id, title: { contains: "Note User" }, type: "account_security" } });
    expect(stranger).toBeGreaterThan(0);
    expect(other).toBe(0);
    await savePrefs(admin, [{ event: "account.security", inApp: true, email: true, sms: false }]);
  });
});
