import nodemailer from "nodemailer";
import { decryptSecret } from "@/server/notify-secret";
import { escapeHtml } from "@/server/notify-templates";

export type EmailConfig = {
  enabled: boolean;
  host: string;
  port: number;
  username: string;
  passwordEnc: string;
  encryption: "ssl" | "starttls" | "none";
  fromEmail: string;
  fromName: string;
  replyTo: string;
  timeoutMs: number;
};

export type SmsConfig = {
  enabled: boolean;
  provider: "twilio" | "http";
  accountSid: string;
  apiKey: string;
  secretEnc: string;
  senderId: string;
  fromNumber: string;
  baseUrl: string;
  countryCode: string;
  timeoutMs: number;
  authStyle: "basic" | "bearer";
};

export type SendResult = { status: "accepted"; provider: string; providerMessageId: string };

export class DeliveryError extends Error {
  temporary: boolean;
  constructor(message: string, temporary: boolean) {
    super(message);
    this.temporary = temporary;
  }
}

export const emptyEmail = (): EmailConfig => ({
  enabled: false,
  host: "",
  port: 587,
  username: "",
  passwordEnc: "",
  encryption: "starttls",
  fromEmail: "",
  fromName: "KhojSewa",
  replyTo: "",
  timeoutMs: 15000,
});

export const emptySms = (): SmsConfig => ({
  enabled: false,
  provider: "twilio",
  accountSid: "",
  apiKey: "",
  secretEnc: "",
  senderId: "",
  fromNumber: "",
  baseUrl: "",
  countryCode: "977",
  timeoutMs: 15000,
  authStyle: "basic",
});

export function publicEmail(config: EmailConfig) {
  return {
    enabled: config.enabled,
    host: config.host,
    port: config.port,
    username: config.username,
    encryption: config.encryption,
    fromEmail: config.fromEmail,
    fromName: config.fromName,
    replyTo: config.replyTo,
    timeoutMs: config.timeoutMs,
    passwordSet: Boolean(config.passwordEnc),
  };
}

export function publicSms(config: SmsConfig) {
  return {
    enabled: config.enabled,
    provider: config.provider,
    accountSid: config.accountSid,
    apiKey: config.apiKey,
    senderId: config.senderId,
    fromNumber: config.fromNumber,
    baseUrl: config.baseUrl,
    countryCode: config.countryCode,
    timeoutMs: config.timeoutMs,
    authStyle: config.authStyle,
    secretSet: Boolean(config.secretEnc),
  };
}

export function normalizePhone(input: string, countryCode: string) {
  const digits = input.replace(/[^\d+]/g, "");
  if (!digits) throw new DeliveryError("Phone number is missing", false);
  if (digits.startsWith("+")) return digits;
  const code = countryCode.replace(/\D/g, "") || "977";
  const local = digits.replace(/^0+/, "");
  return `+${code}${local}`;
}

export function emailDocument(input: { title: string; body: string; brand: string; logo: string; site: string; fromName: string }) {
  const paragraphs = escapeHtml(input.body).split(/\n{2,}/).map((part) => `<p style="margin:0 0 12px">${part.replace(/\n/g, "<br>")}</p>`).join("");
  const link = input.body.match(/https?:\/\/[^\s]+/);
  const cta = link ? `<p style="margin:20px 0"><a href="${escapeHtml(link[0])}" style="background:${input.brand};color:#ffffff;text-decoration:none;padding:10px 16px;border-radius:999px;display:inline-block">Open</a></p>` : "";
  const logo = input.logo ? `<img src="${escapeHtml(input.logo)}" alt="" height="36" style="height:36px">` : `<strong>${escapeHtml(input.fromName)}</strong>`;
  return `<!doctype html><html><body style="margin:0;background:#f4f6f8;font-family:Arial,sans-serif;color:#1c2430"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px"><table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:16px;overflow:hidden"><tr><td style="padding:20px 24px;background:${input.brand};color:#ffffff">${logo}</td></tr><tr><td style="padding:24px"><h1 style="font-size:20px;margin:0 0 12px">${escapeHtml(input.title)}</h1>${paragraphs}${cta}</td></tr><tr><td style="padding:16px 24px;color:#667085;font-size:12px">${escapeHtml(input.fromName)} · <a href="${escapeHtml(input.site)}">${escapeHtml(input.site)}</a><br>Transactional notices about your account, listings and inquiries are not marketing mail.</td></tr></table></td></tr></table></body></html>`;
}

type MailMessage = { to: string; subject: string; text: string; html: string };

let mailTransport: ((config: EmailConfig, message: MailMessage) => Promise<SendResult>) | null = null;

export function setMailTransportForTests(fn: ((config: EmailConfig, message: MailMessage) => Promise<SendResult>) | null) {
  mailTransport = fn;
}

export async function sendEmail(config: EmailConfig, message: MailMessage): Promise<SendResult> {
  if (!config.enabled) throw new DeliveryError("Email delivery is disabled", false);
  if (!config.host || !config.fromEmail || !config.passwordEnc) throw new DeliveryError("SMTP settings are incomplete", false);
  if (mailTransport) return mailTransport(config, message);
  const password = decryptSecret(config.passwordEnc);
  const secure = config.encryption === "ssl";
  const transporter = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure,
    auth: config.username ? { user: config.username, pass: password } : undefined,
    requireTLS: config.encryption === "starttls",
    connectionTimeout: config.timeoutMs,
    greetingTimeout: config.timeoutMs,
    socketTimeout: config.timeoutMs,
  });
  try {
    const info = await transporter.sendMail({
      from: config.fromName ? `"${config.fromName.replace(/"/g, "")}" <${config.fromEmail}>` : config.fromEmail,
      to: message.to,
      replyTo: config.replyTo || undefined,
      subject: message.subject,
      text: message.text,
      html: message.html,
    });
    const accepted = Array.isArray(info.accepted) ? info.accepted.map(String) : [];
    if (!accepted.includes(message.to) && info.rejected && (info.rejected as string[]).length) {
      throw new DeliveryError("The mail server rejected the recipient", false);
    }
    return { status: "accepted", provider: "smtp", providerMessageId: info.messageId || "" };
  } catch (error) {
    if (error instanceof DeliveryError) throw error;
    const response = error instanceof Error ? error.message : "SMTP connection failed";
    const code = typeof error === "object" && error && "responseCode" in error ? Number((error as { responseCode?: number }).responseCode) : 0;
    const temporary = code >= 400 && code < 500 || /timeout|ECONN|ETIMEDOUT|EAI_AGAIN|socket/i.test(response);
    throw new DeliveryError(response.slice(0, 500), temporary);
  }
}

type SmsMessage = { to: string; body: string };

let smsTransport: ((config: SmsConfig, message: SmsMessage) => Promise<SendResult>) | null = null;

export function setSmsTransportForTests(fn: ((config: SmsConfig, message: SmsMessage) => Promise<SendResult>) | null) {
  smsTransport = fn;
}

export async function sendSms(config: SmsConfig, message: SmsMessage): Promise<SendResult> {
  if (!config.enabled) throw new DeliveryError("SMS delivery is disabled", false);
  if (!config.secretEnc) throw new DeliveryError("SMS credentials are incomplete", false);
  const to = normalizePhone(message.to, config.countryCode);
  if (!message.body.trim()) throw new DeliveryError("SMS message is empty", false);
  if (smsTransport) return smsTransport(config, { ...message, to });
  const secret = decryptSecret(config.secretEnc);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), config.timeoutMs);
  try {
    if (config.provider === "twilio") {
      if (!config.accountSid || !config.fromNumber) throw new DeliveryError("Twilio account SID and sender number are required", false);
      const url = `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(config.accountSid)}/Messages.json`;
      const response = await fetch(url, {
        method: "POST",
        signal: controller.signal,
        headers: {
          Authorization: `Basic ${Buffer.from(`${config.accountSid}:${secret}`).toString("base64")}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({ To: to, From: config.fromNumber, Body: message.body }),
      });
      const payload = await response.json().catch(() => ({})) as { sid?: string; status?: string; message?: string };
      if (!response.ok) throw new DeliveryError(payload.message || `Twilio returned ${response.status}`, response.status === 429 || response.status >= 500);
      return { status: "accepted", provider: "twilio", providerMessageId: payload.sid || "" };
    }
    if (!config.baseUrl) throw new DeliveryError("SMS API address is required", false);
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (config.authStyle === "bearer") headers.Authorization = `Bearer ${secret}`;
    else headers.Authorization = `Basic ${Buffer.from(`${config.apiKey}:${secret}`).toString("base64")}`;
    const response = await fetch(config.baseUrl, {
      method: "POST",
      signal: controller.signal,
      headers,
      body: JSON.stringify({ to, from: config.fromNumber, senderId: config.senderId, message: message.body }),
    });
    const payload = await response.json().catch(() => ({})) as { id?: string; sid?: string; message_id?: string; messageId?: string; message?: string; error?: string };
    if (!response.ok) throw new DeliveryError(payload.message || payload.error || `SMS provider returned ${response.status}`, response.status === 429 || response.status >= 500);
    return { status: "accepted", provider: "http", providerMessageId: payload.sid || payload.messageId || payload.message_id || payload.id || "" };
  } catch (error) {
    if (error instanceof DeliveryError) throw error;
    const aborted = error instanceof Error && error.name === "AbortError";
    throw new DeliveryError(aborted ? "SMS provider timed out" : "SMS provider could not be reached", true);
  } finally {
    clearTimeout(timer);
  }
}
