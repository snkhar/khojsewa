import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import { requirePermission } from "@/server/access";
import { audit } from "@/server/audit";
import type { SessionUser } from "@/lib/types";
import { NOTIFY_EVENTS, eventDefinition } from "@/server/notify-catalog";

export type TemplateDraft = { event: string; channel: "email" | "sms"; locale: "en" | "ne"; subject: string; body: string; enabled: boolean };

const samples: Record<string, string> = {
  user_name: "Sita Sharma",
  owner_name: "Ramesh Shrestha",
  property_title: "House in Baluwatar",
  property_url: "https://khojsewa.local/property/example",
  inquiry_reference: "KS20261203-TEST",
  message_preview: "Is this property still available?",
  expiry_date: "15 Dec 2026",
  request_reference: "KS-1001",
  reason: "Please add a clearer photo.",
  status: "In review",
  recipient: "user@example.com",
};

function pair(en: string, ne: string) {
  return { en, ne };
}

const copy: Record<string, { subject: ReturnType<typeof pair>; body: ReturnType<typeof pair>; sms: ReturnType<typeof pair> }> = {
  "account.welcome": {
    subject: pair("Welcome to KhojSewa", "खोजसेवामा स्वागत छ"),
    body: pair("Hello {{user_name}}, your KhojSewa account is ready.", "नमस्ते {{user_name}}, तपाईंको खोजसेवा खाता तयार छ।"),
    sms: pair("KhojSewa: welcome {{user_name}}. Your account is ready.", "खोजसेवा: {{user_name}}, तपाईंको खाता तयार छ।"),
  },
  "account.status": {
    subject: pair("Your KhojSewa account status changed", "तपाईंको खाताको अवस्था बदलियो"),
    body: pair("Hello {{user_name}}, your account status is now {{status}}.", "नमस्ते {{user_name}}, तपाईंको खाता अब {{status}} छ।"),
    sms: pair("KhojSewa: {{user_name}}, account status is {{status}}.", "खोजसेवा: {{user_name}}, खाता अब {{status}} छ।"),
  },
  "account.security": {
    subject: pair("Your KhojSewa password was changed", "तपाईंको पासवर्ड बदलियो"),
    body: pair("Hello {{user_name}}, the password on your account was just changed. If this was not you, contact KhojSewa support.", "नमस्ते {{user_name}}, तपाईंको खाताको पासवर्ड अहिले बदलियो। यदि तपाईंले गर्नुभएको होइन भने खोजसेवालाई सम्पर्क गर्नुहोस्।"),
    sms: pair("KhojSewa: {{user_name}}, your password was changed.", "खोजसेवा: {{user_name}}, पासवर्ड बदलियो।"),
  },
  "property.submitted": {
    subject: pair("We received your listing", "तपाईंको सूची प्राप्त भयो"),
    body: pair("Hello {{user_name}}, “{{property_title}}” was submitted and is waiting for review.", "नमस्ते {{user_name}}, “{{property_title}}” पठाइयो र समीक्षाको पर्खाइमा छ।"),
    sms: pair("KhojSewa: “{{property_title}}” is waiting for review.", "खोजसेवा: “{{property_title}}” समीक्षाको पर्खाइमा छ।"),
  },
  "property.approved": {
    subject: pair("Your listing is now public", "तपाईंको सूची सार्वजनिक भयो"),
    body: pair("Hello {{user_name}}, “{{property_title}}” has been approved.", "नमस्ते {{user_name}}, “{{property_title}}” स्वीकृत भयो।"),
    sms: pair("KhojSewa: “{{property_title}}” is now public.", "खोजसेवा: “{{property_title}}” अब सार्वजनिक छ।"),
  },
  "property.rejected": {
    subject: pair("Your listing needs changes", "तपाईंको सूचीमा परिवर्तन चाहिन्छ"),
    body: pair("Hello {{user_name}}, “{{property_title}}” was not approved. {{reason}}", "नमस्ते {{user_name}}, “{{property_title}}” स्वीकृत भएन। {{reason}}"),
    sms: pair("KhojSewa: “{{property_title}}” needs changes. {{reason}}", "खोजसेवा: “{{property_title}}” मा परिवर्तन चाहिन्छ। {{reason}}"),
  },
  "property.suspended": {
    subject: pair("Your listing was suspended", "तपाईंको सूची निलम्बित भयो"),
    body: pair("Hello {{user_name}}, “{{property_title}}” is suspended. {{reason}}", "नमस्ते {{user_name}}, “{{property_title}}” निलम्बित छ। {{reason}}"),
    sms: pair("KhojSewa: “{{property_title}}” is suspended.", "खोजसेवा: “{{property_title}}” निलम्बित छ।"),
  },
  "property.expired": {
    subject: pair("Your listing has expired", "तपाईंको सूचीको म्याद सकियो"),
    body: pair("Hello {{user_name}}, “{{property_title}}” is no longer public. You can renew it from your dashboard.", "नमस्ते {{user_name}}, “{{property_title}}” अब सार्वजनिक छैन। ड्यासबोर्डबाट नवीकरण गर्न सक्नुहुन्छ।"),
    sms: pair("KhojSewa: “{{property_title}}” has expired.", "खोजसेवा: “{{property_title}}” को म्याद सकियो।"),
  },
  "property.expiry": {
    subject: pair("Your listing expires soon", "तपाईंको सूचीको म्याद चाँडै सकिँदै"),
    body: pair("Hello {{user_name}}, “{{property_title}}” expires on {{expiry_date}}.", "नमस्ते {{user_name}}, “{{property_title}}” को म्याद {{expiry_date}} मा सकिन्छ।"),
    sms: pair("KhojSewa: “{{property_title}}” expires {{expiry_date}}.", "खोजसेवा: “{{property_title}}” को म्याद {{expiry_date}}।"),
  },
  "property.renewed": {
    subject: pair("Your listing was renewed", "तपाईंको सूची नवीकरण भयो"),
    body: pair("Hello {{user_name}}, “{{property_title}}” is active again until {{expiry_date}}.", "नमस्ते {{user_name}}, “{{property_title}}” फेरि सक्रिय छ, म्याद {{expiry_date}} सम्म।"),
    sms: pair("KhojSewa: “{{property_title}}” was renewed until {{expiry_date}}.", "खोजसेवा: “{{property_title}}” {{expiry_date}} सम्म नवीकरण भयो।"),
  },
  "property.status": {
    subject: pair("Update on your listing", "तपाईंको सूचीबारे जानकारी"),
    body: pair("Hello {{user_name}}, there is an update for “{{property_title}}”. {{reason}}", "नमस्ते {{user_name}}, “{{property_title}}” बारे अद्यावधिक छ। {{reason}}"),
    sms: pair("KhojSewa: update for “{{property_title}}”.", "खोजसेवा: “{{property_title}}” बारे अद्यावधिक।"),
  },
  "inquiry.new": {
    subject: pair("New inquiry for your listing", "तपाईंको सूचीमा नयाँ सोधपुछ"),
    body: pair("{{user_name}} asked about “{{property_title}}”. Reference {{inquiry_reference}}. {{message_preview}}", "{{user_name}} ले “{{property_title}}” बारे सोध्नुभयो। सन्दर्भ {{inquiry_reference}}। {{message_preview}}"),
    sms: pair("KhojSewa: new inquiry {{inquiry_reference}} for “{{property_title}}”.", "खोजसेवा: “{{property_title}}” मा नयाँ सोधपुछ {{inquiry_reference}}।"),
  },
  "inquiry.reply": {
    subject: pair("New reply to your inquiry", "तपाईंको सोधपुछमा नयाँ जवाफ"),
    body: pair("{{owner_name}} replied about “{{property_title}}”. Reference {{inquiry_reference}}. {{message_preview}}", "{{owner_name}} ले “{{property_title}}” बारे जवाफ दिनुभयो। सन्दर्भ {{inquiry_reference}}। {{message_preview}}"),
    sms: pair("KhojSewa: reply on {{inquiry_reference}} for “{{property_title}}”.", "खोजसेवा: {{inquiry_reference}} मा जवाफ आयो।"),
  },
  "inquiry.message": {
    subject: pair("New message on an inquiry", "सोधपुछमा नयाँ सन्देश"),
    body: pair("{{user_name}} sent a message about “{{property_title}}”. Reference {{inquiry_reference}}. {{message_preview}}", "{{user_name}} ले “{{property_title}}” बारे सन्देश पठाउनुभयो। सन्दर्भ {{inquiry_reference}}। {{message_preview}}"),
    sms: pair("KhojSewa: new message on {{inquiry_reference}}.", "खोजसेवा: {{inquiry_reference}} मा नयाँ सन्देश।"),
  },
  "inquiry.closed": {
    subject: pair("An inquiry was closed", "सोधपुछ बन्द भयो"),
    body: pair("The inquiry {{inquiry_reference}} about “{{property_title}}” is closed.", "“{{property_title}}” को सोधपुछ {{inquiry_reference}} बन्द भयो।"),
    sms: pair("KhojSewa: inquiry {{inquiry_reference}} is closed.", "खोजसेवा: सोधपुछ {{inquiry_reference}} बन्द भयो।"),
  },
  "inquiry.reopened": {
    subject: pair("An inquiry was reopened", "सोधपुछ फेरि खुल्यो"),
    body: pair("The inquiry {{inquiry_reference}} about “{{property_title}}” is open again.", "“{{property_title}}” को सोधपुछ {{inquiry_reference}} फेरि खुल्यो।"),
    sms: pair("KhojSewa: inquiry {{inquiry_reference}} is open again.", "खोजसेवा: सोधपुछ {{inquiry_reference}} फेरि खुल्यो।"),
  },
  "video.new": {
    subject: pair("We received your video request", "भिडियो अनुरोध प्राप्त भयो"),
    body: pair("Hello {{user_name}}, video request {{request_reference}} was received.", "नमस्ते {{user_name}}, भिडियो अनुरोध {{request_reference}} प्राप्त भयो।"),
    sms: pair("KhojSewa: video request {{request_reference}} received.", "खोजसेवा: भिडियो अनुरोध {{request_reference}} प्राप्त भयो।"),
  },
  "video.updated": {
    subject: pair("Your video request was updated", "भिडियो अनुरोध अद्यावधिक भयो"),
    body: pair("Hello {{user_name}}, request {{request_reference}} is now {{status}}.", "नमस्ते {{user_name}}, अनुरोध {{request_reference}} अब {{status}} छ।"),
    sms: pair("KhojSewa: request {{request_reference}} is {{status}}.", "खोजसेवा: अनुरोध {{request_reference}} अब {{status}}।"),
  },
  "admin.registration": {
    subject: pair("New KhojSewa account", "नयाँ खोजसेवा खाता"),
    body: pair("{{user_name}} created an account.", "{{user_name}} ले खाता बनाउनुभयो।"),
    sms: pair("KhojSewa admin: new account for {{user_name}}.", "खोजसेवा: नयाँ खाता {{user_name}}।"),
  },
  "admin.property": {
    subject: pair("A listing is waiting for review", "सूची समीक्षा पर्खाइमा"),
    body: pair("{{user_name}} submitted “{{property_title}}”.", "{{user_name}} ले “{{property_title}}” पठाउनुभयो।"),
    sms: pair("KhojSewa admin: review “{{property_title}}”.", "खोजसेवा: “{{property_title}}” समीक्षा पर्खाइमा।"),
  },
  "admin.inquiry": {
    subject: pair("New inquiry activity", "नयाँ सोधपुछ"),
    body: pair("{{user_name}} started inquiry {{inquiry_reference}} about “{{property_title}}”.", "{{user_name}} ले “{{property_title}}” मा सोधपुछ {{inquiry_reference}} सुरु गर्नुभयो।"),
    sms: pair("KhojSewa admin: inquiry {{inquiry_reference}}.", "खोजसेवा: सोधपुछ {{inquiry_reference}}।"),
  },
  "admin.video": {
    subject: pair("New promotional video request", "नयाँ भिडियो अनुरोध"),
    body: pair("{{user_name}} requested a video. Reference {{request_reference}}.", "{{user_name}} ले भिडियो माग्नुभयो। सन्दर्भ {{request_reference}}।"),
    sms: pair("KhojSewa admin: video request {{request_reference}}.", "खोजसेवा: भिडियो अनुरोध {{request_reference}}।"),
  },
  "admin.email_failed": {
    subject: pair("An email could not be sent", "इमेल पठाउन सकिएन"),
    body: pair("Email delivery to {{recipient}} failed.", "{{recipient}} लाई इमेल जान सकेन।"),
    sms: pair("KhojSewa: email to {{recipient}} failed.", "खोजसेवा: {{recipient}} इमेल असफल।"),
  },
  "admin.sms_failed": {
    subject: pair("An SMS could not be submitted", "एसएमएस पठाउन सकिएन"),
    body: pair("SMS submission to {{recipient}} failed.", "{{recipient}} लाई एसएमएस जान सकेन।"),
    sms: pair("KhojSewa: SMS to {{recipient}} failed.", "खोजसेवा: {{recipient}} एसएमएस असफल।"),
  },
};

export function defaultTemplate(event: string, channel: "email" | "sms", locale: "en" | "ne"): TemplateDraft {
  const row = copy[event] || copy["account.welcome"];
  const lang = locale === "en" ? "en" : "ne";
  return {
    event,
    channel,
    locale: lang,
    subject: channel === "email" ? row.subject[lang] : "",
    body: channel === "email" ? row.body[lang] : row.sms[lang],
    enabled: true,
  };
}

export function placeholders(value: string) {
  return [...value.matchAll(/\{\{\s*([a-z0-9_]+)\s*\}\}/gi)].map((match) => match[1]);
}

export function assertTemplate(draft: TemplateDraft) {
  const event = eventDefinition(draft.event);
  if (!event) throw new AppError(422, "Unknown notification event", "VALIDATION");
  if (draft.channel !== "email" && draft.channel !== "sms") throw new AppError(422, "Unknown channel", "VALIDATION");
  const body = draft.body.trim();
  if (!body) throw new AppError(422, "Template message cannot be empty", "VALIDATION");
  if (draft.channel === "email" && !draft.subject.trim()) throw new AppError(422, "Email subject is required", "VALIDATION");
  const used = placeholders(`${draft.subject}\n${body}`);
  const unknown = used.filter((name) => !event.vars.includes(name));
  if (unknown.length) throw new AppError(422, `Unknown template variable: ${unknown[0]}`, "VALIDATION");
  if (/\{\{[^}]*\}\}/.test(body.replace(/\{\{\s*[a-z0-9_]+\s*\}\}/gi, "")) || body.includes("{{")) {
    const leftover = placeholders(body);
    if (leftover.some((name) => !event.vars.includes(name))) throw new AppError(422, "Invalid template variable", "VALIDATION");
  }
}

export function fillTemplate(source: string, vars: Record<string, string>, mode: "html" | "text") {
  const missing: string[] = [];
  const rendered = source.replace(/\{\{\s*([a-z0-9_]+)\s*\}\}/gi, (_match, name: string) => {
    if (!(name in vars)) {
      missing.push(name);
      return "";
    }
    const value = vars[name] ?? "";
    return mode === "html" ? escapeHtml(value) : value;
  });
  if (missing.length || rendered.includes("{{")) return null;
  return rendered;
}

export function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char] || char);
}

export function smsParts(message: string) {
  const unicode = /[^\u0000-\u007f]/.test(message);
  const single = unicode ? 70 : 160;
  const part = unicode ? 67 : 153;
  const segments = message.length <= single ? 1 : Math.ceil(message.length / part);
  return { characters: message.length, unicode, segments, limit: single };
}

export function previewTemplate(draft: Pick<TemplateDraft, "subject" | "body" | "channel">) {
  const subject = fillTemplate(draft.subject, samples, "text") ?? draft.subject;
  const body = fillTemplate(draft.body, samples, draft.channel === "email" ? "html" : "text") ?? draft.body;
  return { subject, body, sms: draft.channel === "sms" ? smsParts(fillTemplate(draft.body, samples, "text") || draft.body) : null };
}

export async function ensureTemplates() {
  const existing = await prisma.notificationTemplate.count();
  if (existing >= NOTIFY_EVENTS.length * 4) return;
  for (const event of NOTIFY_EVENTS) {
    for (const channel of ["email", "sms"] as const) {
      for (const locale of ["en", "ne"] as const) {
        const draft = defaultTemplate(event.key, channel, locale);
        await prisma.notificationTemplate.upsert({
          where: { event_channel_locale: { event: event.key, channel, locale } },
          update: {},
          create: draft,
        });
      }
    }
  }
}

export async function saveTemplateDraft(actor: SessionUser, draft: TemplateDraft) {
  requirePermission(actor, "settings.manage");
  assertTemplate(draft);
  const saved = await prisma.notificationTemplate.upsert({
    where: { event_channel_locale: { event: draft.event, channel: draft.channel, locale: draft.locale } },
    update: { subject: draft.subject.trim(), body: draft.body.trim(), enabled: draft.enabled },
    create: { ...draft, subject: draft.subject.trim(), body: draft.body.trim() },
  });
  await audit(actor.id, "notify.template", "notification_template", saved.id, { event: draft.event, channel: draft.channel });
  return saved;
}

export async function restoreTemplate(actor: SessionUser, event: string, channel: "email" | "sms", locale: "en" | "ne") {
  requirePermission(actor, "settings.manage");
  const draft = defaultTemplate(event, channel, locale);
  return saveTemplateDraft(actor, draft);
}

export async function loadTemplate(event: string, channel: "email" | "sms", locale: string) {
  const lang = locale === "en" ? "en" : "ne";
  const row = await prisma.notificationTemplate.findUnique({ where: { event_channel_locale: { event, channel, locale: lang } } });
  if (row) return row;
  const fallback = defaultTemplate(event, channel, lang);
  return { ...fallback, id: "", updatedAt: new Date() };
}
