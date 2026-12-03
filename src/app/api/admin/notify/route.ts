import { assertSameOrigin, fail, ok, requireActor } from "@/lib/http";
import { AppError } from "@/lib/errors";
import { requirePermission } from "@/server/access";
import { audit } from "@/server/audit";
import { saveEmailConfig, saveSmsConfig, savePrefs, readEmailConfig, readSmsConfig } from "@/server/notify-store";
import { sendEmail, sendSms, DeliveryError, emailDocument } from "@/server/notify-delivery";
import { getAllSettings } from "@/server/settings";
import { prisma } from "@/lib/prisma";
import { recordDirectAttempt, retryJob, processDueJobs } from "@/server/notify-jobs";
import { saveTemplateDraft, restoreTemplate, previewTemplate, type TemplateDraft } from "@/server/notify-templates";
import { siteUrl } from "@/lib/site-url";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const actor = requirePermission(await requireActor(request), "settings.manage");
    const body = await request.json().catch(() => ({})) as Record<string, unknown>;
    const action = typeof body.action === "string" ? body.action : "";
    if (action === "save-email") return ok(await saveEmailConfig(actor, body));
    if (action === "save-sms") return ok(await saveSmsConfig(actor, body));
    if (action === "save-prefs") return ok(await savePrefs(actor, body.rows));
    if (action === "save-template") return ok(await saveTemplateDraft(actor, templateOf(body)));
    if (action === "restore-template") {
      const channel = body.channel === "sms" ? "sms" : "email";
      const locale = body.locale === "en" ? "en" : "ne";
      return ok(await restoreTemplate(actor, String(body.event || ""), channel, locale));
    }
    if (action === "preview-template") return ok(previewTemplate(templateOf(body)));
    if (action === "test-email") return ok(await testEmail(actor.id, body));
    if (action === "test-sms") return ok(await testSms(actor.id, body));
    if (action === "purge-logs") {
      const cutoff = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
      const removed = await prisma.notificationDeliveryLog.deleteMany({
        where: { createdAt: { lt: cutoff }, status: { in: ["ACCEPTED", "DELIVERED", "FAILED", "CANCELLED"] } },
      });
      await audit(actor.id, "notify.purge_logs", "notification_delivery_log", "old", { count: removed.count });
      return ok({ count: removed.count });
    }
    if (action === "retry") {
      const id = typeof body.id === "string" ? body.id : "";
      const job = await retryJob(id);
      if (!job) throw new AppError(404, "That delivery cannot be retried", "NOT_FOUND");
      await audit(actor.id, "notify.retry", "notification_job", id);
      await processDueJobs();
      return ok({ id: job.id, status: job.status });
    }
    throw new AppError(422, "Unknown action", "VALIDATION");
  } catch (error) {
    return fail(error);
  }
}

function templateOf(body: Record<string, unknown>): TemplateDraft {
  return {
    event: String(body.event || ""),
    channel: body.channel === "sms" ? "sms" : "email",
    locale: body.locale === "en" ? "en" : "ne",
    subject: String(body.subject || ""),
    body: String(body.body || ""),
    enabled: body.enabled !== false,
  };
}

async function testEmail(actorId: string, body: Record<string, unknown>) {
  const to = String(body.to || "").trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) throw new AppError(422, "Enter a test email address", "DELIVERY");
  const config = await readEmailConfig();
  const settings = await getAllSettings();
  const brand = /^#[0-9a-fA-F]{6}$/.test(settings.theme_primary || "") ? settings.theme_primary : "#1f8a7b";
  const site = siteUrl();
  const text = "This is a KhojSewa SMTP test. The mail server accepted this message.";
  try {
    const sent = await sendEmail(config, {
      to,
      subject: "KhojSewa SMTP test",
      text,
      html: emailDocument({ title: "SMTP test", body: text, brand, logo: "", site, fromName: config.fromName || "KhojSewa" }),
    });
    await recordDirectAttempt({ event: "system.test", recipient: to, channel: "email", provider: sent.provider, status: "ACCEPTED", providerMessageId: sent.providerMessageId });
    await audit(actorId, "notify.test_email", "notification_settings", "email", { to });
    return { accepted: true, providerMessageId: sent.providerMessageId };
  } catch (error) {
    const message = error instanceof Error ? error.message : "SMTP test failed";
    await recordDirectAttempt({ event: "system.test", recipient: to, channel: "email", provider: "smtp", status: "FAILED", error: message });
    throw new AppError(422, message, "DELIVERY");
  }
}

async function testSms(actorId: string, body: Record<string, unknown>) {
  const to = String(body.to || "").trim();
  if (to.replace(/\D/g, "").length < 8) throw new AppError(422, "Enter a test mobile number", "DELIVERY");
  const config = await readSmsConfig();
  try {
    const sent = await sendSms(config, { to, body: "KhojSewa SMS test. The provider accepted this message." });
    await recordDirectAttempt({ event: "system.test", recipient: to, channel: "sms", provider: sent.provider, status: "ACCEPTED", providerMessageId: sent.providerMessageId });
    await audit(actorId, "notify.test_sms", "notification_settings", "sms", { to });
    return { accepted: true, providerMessageId: sent.providerMessageId, delivery: "accepted" };
  } catch (error) {
    const message = error instanceof DeliveryError ? error.message : error instanceof Error ? error.message : "SMS test failed";
    await recordDirectAttempt({ event: "system.test", recipient: to, channel: "sms", provider: config.provider, status: "FAILED", error: message });
    throw new AppError(422, message, "DELIVERY");
  }
}
