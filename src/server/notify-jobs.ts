import { prisma } from "@/lib/prisma";
import { getAllSettings } from "@/server/settings";
import { readEmailConfig, readSmsConfig } from "@/server/notify-store";
import { emailDocument, sendEmail, sendSms, DeliveryError, type EmailConfig, type SmsConfig } from "@/server/notify-delivery";
import { fillTemplate, loadTemplate } from "@/server/notify-templates";

export type Outbound = {
  userId: string;
  event: string;
  channel: "email" | "sms";
  recipient: string;
  locale: string;
  noticeTitle: string;
  noticeBody: string;
  vars: Record<string, string>;
  idempotencyKey: string;
};

const backoff = [30_000, 120_000, 480_000, 1_800_000];

export function retryDelay(attempt: number) {
  return backoff[Math.min(attempt, backoff.length - 1)];
}

let working = false;

export async function enqueueOutbound(item: Outbound) {
  const existing = await prisma.notificationJob.findUnique({ where: { idempotencyKey: item.idempotencyKey } });
  if (existing) return existing;
  try {
  const job = await prisma.notificationJob.create({
    data: {
      userId: item.userId,
      event: item.event,
      channel: item.channel,
      recipient: item.recipient,
      payload: JSON.stringify({ locale: item.locale, noticeTitle: item.noticeTitle, noticeBody: item.noticeBody, vars: item.vars }),
      idempotencyKey: item.idempotencyKey,
      status: "QUEUED",
    },
  });
  kickNotificationWorker();
  return job;
  } catch (error) {
    const known = await prisma.notificationJob.findUnique({ where: { idempotencyKey: item.idempotencyKey } });
    if (known) return known;
    throw error;
  }
}

export function kickNotificationWorker() {
  if (working) return;
  setTimeout(() => {
    void processDueJobs().catch((error) => console.error(error));
  }, 20);
}

export async function processDueJobs(limit = 8) {
  if (working) return { processed: 0 };
  working = true;
  let processed = 0;
  try {
    await prisma.notificationJob.updateMany({
      where: { status: "PROCESSING", updatedAt: { lt: new Date(Date.now() - 15 * 60 * 1000) } },
      data: { status: "QUEUED", nextRunAt: new Date() },
    });
    const due = await prisma.notificationJob.findMany({
      where: { status: "QUEUED", nextRunAt: { lte: new Date() } },
      orderBy: { nextRunAt: "asc" },
      take: limit,
    });
    for (const job of due) {
      const claimed = await prisma.notificationJob.updateMany({ where: { id: job.id, status: "QUEUED" }, data: { status: "PROCESSING" } });
      if (!claimed.count) continue;
      await deliverJob(job.id);
      processed += 1;
    }
  } finally {
    working = false;
  }
  return { processed };
}

async function deliverJob(id: string) {
  const job = await prisma.notificationJob.findUnique({ where: { id } });
  if (!job || job.status !== "PROCESSING") return;
  const attempt = job.attempts + 1;
  const payload = JSON.parse(job.payload) as { locale: string; noticeTitle: string; noticeBody: string; vars: Record<string, string> };
  try {
    const result = job.channel === "sms"
      ? await deliverSms(job.event, job.recipient, payload)
      : await deliverEmail(job.event, job.recipient, payload);
    await prisma.notificationJob.update({ where: { id }, data: { status: "ACCEPTED", attempts: attempt, lastError: null } });
    await prisma.notificationDeliveryLog.create({
      data: {
        jobId: id,
        event: job.event,
        recipient: job.recipient,
        channel: job.channel,
        templateName: result.templateName,
        provider: result.provider,
        status: "ACCEPTED",
        providerMessageId: result.providerMessageId || null,
        attempt,
      },
    });
  } catch (error) {
    const temporary = error instanceof DeliveryError ? error.temporary : true;
    const message = error instanceof Error ? error.message.slice(0, 500) : "Delivery failed";
    const again = temporary && attempt < job.maxAttempts;
    await prisma.notificationJob.update({
      where: { id },
      data: {
        status: again ? "QUEUED" : "FAILED",
        attempts: attempt,
        lastError: message,
        nextRunAt: new Date(Date.now() + (again ? retryDelay(attempt) : 0)),
      },
    });
    await prisma.notificationDeliveryLog.create({
      data: {
        jobId: id,
        event: job.event,
        recipient: job.recipient,
        channel: job.channel,
        templateName: job.event,
        provider: job.channel === "sms" ? "sms" : "smtp",
        status: "FAILED",
        error: message,
        attempt,
      },
    });
    if (!again) await alertFailure(job.channel, job.recipient);
  }
}

async function messageFor(event: string, channel: "email" | "sms", locale: string, noticeTitle: string, noticeBody: string, vars: Record<string, string>) {
  const template = await loadTemplate(event, channel, locale);
  if (!template.enabled) return null;
  const body = fillTemplate(template.body, vars, "text");
  const subject = channel === "email" ? fillTemplate(template.subject, vars, "text") : noticeTitle;
  if (!body || (channel === "email" && !subject)) {
    return { subject: noticeTitle, body: noticeBody, templateName: "fallback" };
  }
  return { subject: subject || noticeTitle, body, templateName: event };
}

async function deliverEmail(event: string, recipient: string, payload: { locale: string; noticeTitle: string; noticeBody: string; vars: Record<string, string> }) {
  const config = await readEmailConfig();
  const content = await messageFor(event, "email", payload.locale, payload.noticeTitle, payload.noticeBody, payload.vars);
  if (!content) throw new DeliveryError("Email template is disabled", false);
  const settings = await getAllSettings();
  const brand = /^#[0-9a-fA-F]{6}$/.test(settings.theme_primary || "") ? settings.theme_primary : "#1f8a7b";
  const site = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
  const logoPath = settings.site_logo || settings.builder_logo || "";
  const logo = logoPath.startsWith("http") ? logoPath : logoPath.startsWith("/") ? `${site}${logoPath}` : "";
  const html = emailDocument({ title: content.subject, body: content.body, brand, logo, site, fromName: config.fromName || settings.platform_name || "KhojSewa" });
  const sent = await sendEmail(config, { to: recipient, subject: content.subject, text: content.body, html });
  return { ...sent, templateName: content.templateName };
}

async function deliverSms(event: string, recipient: string, payload: { locale: string; noticeTitle: string; noticeBody: string; vars: Record<string, string> }) {
  const config = await readSmsConfig();
  const content = await messageFor(event, "sms", payload.locale, payload.noticeTitle, payload.noticeBody, payload.vars);
  if (!content) throw new DeliveryError("SMS template is disabled", false);
  const sent = await sendSms(config, { to: recipient, body: content.body });
  return { ...sent, templateName: content.templateName };
}

async function alertFailure(channel: string, recipient: string) {
  const { notifyAdmins } = await import("@/server/notify");
  await notifyAdmins({
    type: channel === "sms" ? "admin_sms_failed" : "admin_email_failed",
    titleKey: channel === "sms" ? "notify.smsFailed.title" : "notify.emailFailed.title",
    bodyKey: channel === "sms" ? "notify.smsFailed.body" : "notify.emailFailed.body",
    vars: { recipient },
    link: "/admin/settings/notifications?tab=logs",
  }, { channels: { inApp: true, email: false, sms: false } }).catch(() => undefined);
}

export async function retryJob(id: string) {
  const job = await prisma.notificationJob.findUnique({ where: { id } });
  if (!job || (job.status !== "FAILED" && job.status !== "CANCELLED")) return null;
  return prisma.notificationJob.update({
    where: { id },
    data: { status: "QUEUED", nextRunAt: new Date(), maxAttempts: Math.max(job.maxAttempts, job.attempts + 1) },
  });
}

export async function recordDirectAttempt(input: { event: string; recipient: string; channel: string; provider: string; status: "ACCEPTED" | "FAILED"; providerMessageId?: string; error?: string }) {
  await prisma.notificationDeliveryLog.create({
    data: {
      event: input.event,
      recipient: input.recipient,
      channel: input.channel,
      templateName: input.event,
      provider: input.provider,
      status: input.status,
      providerMessageId: input.providerMessageId || null,
      error: input.error || null,
      attempt: 1,
    },
  });
}

export type { EmailConfig, SmsConfig };
