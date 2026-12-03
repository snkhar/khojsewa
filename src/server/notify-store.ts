import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import { requirePermission } from "@/server/access";
import { audit } from "@/server/audit";
import type { SessionUser } from "@/lib/types";
import { encryptSecret, isEncryptedSecret } from "@/server/notify-secret";
import { NOTIFY_EVENTS, type ChannelPrefs } from "@/server/notify-catalog";
import { EmailConfig, SmsConfig, emptyEmail, emptySms, publicEmail, publicSms } from "@/server/notify-delivery";

function asRecord(value: string | undefined) {
  if (!value) return {};
  try {
    const parsed = JSON.parse(value) as unknown;
    return parsed && typeof parsed === "object" ? parsed as Record<string, unknown> : {};
  } catch {
    return {};
  }
}

function text(value: unknown, max: number) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function emailAddress(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export async function readEmailConfig(): Promise<EmailConfig> {
  const row = await prisma.notificationProviderSetting.findUnique({ where: { kind: "email" } });
  const raw = asRecord(row?.config);
  const base = emptyEmail();
  const encryption = raw.encryption === "ssl" || raw.encryption === "none" || raw.encryption === "starttls" ? raw.encryption : base.encryption;
  return {
    ...base,
    enabled: raw.enabled === true,
    host: text(raw.host, 200),
    port: Number(raw.port) > 0 ? Number(raw.port) : base.port,
    username: text(raw.username, 200),
    passwordEnc: text(raw.passwordEnc, 2000),
    encryption,
    fromEmail: text(raw.fromEmail, 200),
    fromName: text(raw.fromName, 120) || base.fromName,
    replyTo: text(raw.replyTo, 200),
    timeoutMs: Number(raw.timeoutMs) >= 3000 ? Math.min(Number(raw.timeoutMs), 60000) : base.timeoutMs,
  };
}

export async function readSmsConfig(): Promise<SmsConfig> {
  const row = await prisma.notificationProviderSetting.findUnique({ where: { kind: "sms" } });
  const raw = asRecord(row?.config);
  const base = emptySms();
  return {
    ...base,
    enabled: raw.enabled === true,
    provider: raw.provider === "http" ? "http" : "twilio",
    accountSid: text(raw.accountSid, 80),
    apiKey: text(raw.apiKey, 200),
    secretEnc: text(raw.secretEnc, 2000),
    senderId: text(raw.senderId, 20),
    fromNumber: text(raw.fromNumber, 20),
    baseUrl: text(raw.baseUrl, 300),
    countryCode: text(raw.countryCode, 4) || base.countryCode,
    timeoutMs: Number(raw.timeoutMs) >= 3000 ? Math.min(Number(raw.timeoutMs), 60000) : base.timeoutMs,
    authStyle: raw.authStyle === "bearer" ? "bearer" : "basic",
  };
}

export async function channelPrefs(event: string): Promise<ChannelPrefs> {
  const known = NOTIFY_EVENTS.find((item) => item.key === event);
  const fallback = known?.defaults || { inApp: true, email: true, sms: false };
  if (!known) return fallback;
  const row = await prisma.notificationPreference.findUnique({ where: { event } });
  if (!row) return fallback;
  return { inApp: row.inApp, email: row.email, sms: row.sms };
}

export async function listPrefs() {
  const rows = await prisma.notificationPreference.findMany();
  const saved = new Map(rows.map((row) => [row.event, row]));
  return NOTIFY_EVENTS.map((event) => {
    const row = saved.get(event.key);
    return { event: event.key, group: event.group, inApp: row?.inApp ?? event.defaults.inApp, email: row?.email ?? event.defaults.email, sms: row?.sms ?? event.defaults.sms };
  });
}

async function saveKind(kind: string, config: unknown) {
  await prisma.notificationProviderSetting.upsert({
    where: { kind },
    update: { config: JSON.stringify(config) },
    create: { kind, config: JSON.stringify(config) },
  });
}

export async function saveEmailConfig(actor: SessionUser, raw: Record<string, unknown>) {
  requirePermission(actor, "settings.manage");
  const current = await readEmailConfig();
  const encryption = raw.encryption === "ssl" || raw.encryption === "none" || raw.encryption === "starttls" ? raw.encryption : "starttls";
  const port = Number(raw.port);
  const fromEmail = text(raw.fromEmail, 200);
  const replyTo = text(raw.replyTo, 200);
  if (raw.enabled === true) {
    if (!text(raw.host, 200) || !(port >= 1 && port <= 65535) || !emailAddress(fromEmail)) {
      throw new AppError(422, "Host, port and from address are required", "VALIDATION");
    }
  }
  if (replyTo && !emailAddress(replyTo)) throw new AppError(422, "Reply-to address is invalid", "VALIDATION");
  let passwordEnc = current.passwordEnc;
  if (raw.clearPassword === true) passwordEnc = "";
  else if (text(raw.password, 200)) passwordEnc = encryptSecret(text(raw.password, 200));
  if (raw.enabled === true && !passwordEnc) throw new AppError(422, "SMTP password is required", "VALIDATION");
  const next: EmailConfig = {
    enabled: raw.enabled === true,
    host: text(raw.host, 200),
    port: port >= 1 && port <= 65535 ? port : 587,
    username: text(raw.username, 200),
    passwordEnc,
    encryption,
    fromEmail,
    fromName: text(raw.fromName, 120) || "KhojSewa",
    replyTo,
    timeoutMs: Number(raw.timeoutMs) >= 3000 ? Math.min(Number(raw.timeoutMs), 60000) : 15000,
  };
  await saveKind("email", next);
  await audit(actor.id, "notify.email", "notification_settings", "email", { enabled: next.enabled, host: next.host });
  return publicEmail(next);
}

export async function saveSmsConfig(actor: SessionUser, raw: Record<string, unknown>) {
  requirePermission(actor, "settings.manage");
  const current = await readSmsConfig();
  const provider = raw.provider === "http" ? "http" : "twilio";
  let secretEnc = current.secretEnc;
  if (raw.clearSecret === true) secretEnc = "";
  else if (text(raw.secret, 200)) secretEnc = encryptSecret(text(raw.secret, 200));
  const baseUrl = text(raw.baseUrl, 300);
  if (baseUrl && !/^https:\/\//.test(baseUrl)) throw new AppError(422, "SMS API address must use HTTPS", "VALIDATION");
  if (raw.enabled === true && !secretEnc) throw new AppError(422, "SMS credential is required", "VALIDATION");
  if (raw.enabled === true && provider === "twilio" && (!text(raw.accountSid, 80) || !text(raw.fromNumber, 20))) {
    throw new AppError(422, "Twilio account SID and sender number are required", "VALIDATION");
  }
  if (raw.enabled === true && provider === "http" && !baseUrl) throw new AppError(422, "SMS API address is required", "VALIDATION");
  const next: SmsConfig = {
    enabled: raw.enabled === true,
    provider,
    accountSid: text(raw.accountSid, 80),
    apiKey: text(raw.apiKey, 200),
    secretEnc,
    senderId: text(raw.senderId, 20),
    fromNumber: text(raw.fromNumber, 20),
    baseUrl,
    countryCode: text(raw.countryCode, 4) || "977",
    timeoutMs: Number(raw.timeoutMs) >= 3000 ? Math.min(Number(raw.timeoutMs), 60000) : 15000,
    authStyle: raw.authStyle === "bearer" ? "bearer" : "basic",
  };
  await saveKind("sms", next);
  await audit(actor.id, "notify.sms", "notification_settings", "sms", { enabled: next.enabled, provider: next.provider });
  return publicSms(next);
}

export async function savePrefs(actor: SessionUser, rows: unknown) {
  requirePermission(actor, "settings.manage");
  if (!Array.isArray(rows)) throw new AppError(422, "Preferences are invalid", "VALIDATION");
  const allowed = new Set(NOTIFY_EVENTS.map((event) => event.key));
  for (const row of rows) {
    if (!row || typeof row !== "object") continue;
    const item = row as Record<string, unknown>;
    const event = text(item.event, 80);
    if (!allowed.has(event)) continue;
    await prisma.notificationPreference.upsert({
      where: { event },
      update: { inApp: item.inApp === true, email: item.email === true, sms: item.sms === true },
      create: { event, inApp: item.inApp === true, email: item.email === true, sms: item.sms === true },
    });
  }
  await audit(actor.id, "notify.prefs", "notification_settings", "prefs");
  return listPrefs();
}

export function maskedSecret(stored: string) {
  return Boolean(stored && isEncryptedSecret(stored));
}
