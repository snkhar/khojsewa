export type ChannelPrefs = { inApp: boolean; email: boolean; sms: boolean };

export type NotifyEvent = {
  key: string;
  group: "account" | "property" | "inquiry" | "video" | "admin";
  vars: string[];
  defaults: ChannelPrefs;
};

export const NOTIFY_EVENTS: NotifyEvent[] = [
  { key: "account.welcome", group: "account", vars: ["user_name"], defaults: { inApp: true, email: true, sms: false } },
  { key: "account.status", group: "account", vars: ["user_name", "status"], defaults: { inApp: true, email: true, sms: false } },
  { key: "account.security", group: "account", vars: ["user_name"], defaults: { inApp: true, email: true, sms: false } },
  { key: "property.submitted", group: "property", vars: ["user_name", "property_title", "property_url"], defaults: { inApp: true, email: true, sms: false } },
  { key: "property.approved", group: "property", vars: ["user_name", "property_title", "property_url"], defaults: { inApp: true, email: true, sms: false } },
  { key: "property.rejected", group: "property", vars: ["user_name", "property_title", "property_url", "reason"], defaults: { inApp: true, email: true, sms: false } },
  { key: "property.suspended", group: "property", vars: ["user_name", "property_title", "property_url", "reason"], defaults: { inApp: true, email: true, sms: false } },
  { key: "property.expired", group: "property", vars: ["user_name", "property_title", "property_url", "expiry_date"], defaults: { inApp: true, email: true, sms: false } },
  { key: "property.expiry", group: "property", vars: ["user_name", "property_title", "property_url", "expiry_date"], defaults: { inApp: true, email: true, sms: false } },
  { key: "property.renewed", group: "property", vars: ["user_name", "property_title", "property_url", "expiry_date"], defaults: { inApp: true, email: true, sms: false } },
  { key: "property.status", group: "property", vars: ["user_name", "property_title", "property_url", "reason"], defaults: { inApp: true, email: true, sms: false } },
  { key: "inquiry.new", group: "inquiry", vars: ["user_name", "owner_name", "property_title", "property_url", "inquiry_reference", "message_preview"], defaults: { inApp: true, email: true, sms: false } },
  { key: "inquiry.reply", group: "inquiry", vars: ["user_name", "owner_name", "property_title", "property_url", "inquiry_reference", "message_preview"], defaults: { inApp: true, email: true, sms: false } },
  { key: "inquiry.message", group: "inquiry", vars: ["user_name", "owner_name", "property_title", "property_url", "inquiry_reference", "message_preview"], defaults: { inApp: true, email: true, sms: false } },
  { key: "inquiry.closed", group: "inquiry", vars: ["user_name", "property_title", "inquiry_reference"], defaults: { inApp: true, email: false, sms: false } },
  { key: "inquiry.reopened", group: "inquiry", vars: ["user_name", "property_title", "inquiry_reference"], defaults: { inApp: true, email: false, sms: false } },
  { key: "video.new", group: "video", vars: ["user_name", "request_reference"], defaults: { inApp: true, email: true, sms: false } },
  { key: "video.updated", group: "video", vars: ["user_name", "request_reference", "status"], defaults: { inApp: true, email: true, sms: false } },
  { key: "admin.registration", group: "admin", vars: ["user_name"], defaults: { inApp: true, email: false, sms: false } },
  { key: "admin.property", group: "admin", vars: ["user_name", "property_title"], defaults: { inApp: true, email: false, sms: false } },
  { key: "admin.inquiry", group: "admin", vars: ["user_name", "property_title", "inquiry_reference"], defaults: { inApp: true, email: false, sms: false } },
  { key: "admin.video", group: "admin", vars: ["user_name", "request_reference"], defaults: { inApp: true, email: false, sms: false } },
  { key: "admin.email_failed", group: "admin", vars: ["recipient"], defaults: { inApp: true, email: false, sms: false } },
  { key: "admin.sms_failed", group: "admin", vars: ["recipient"], defaults: { inApp: true, email: false, sms: false } },
];

const byKey = new Map(NOTIFY_EVENTS.map((event) => [event.key, event]));

export function eventDefinition(key: string) {
  return byKey.get(key) ?? null;
}

export function eventForType(type: string) {
  if (type.startsWith("listing_warn_")) return "property.expiry";
  const map: Record<string, string> = {
    listing_submitted: "property.submitted",
    listing_review: "admin.property",
    listing_approved: "property.approved",
    listing_rejected: "property.rejected",
    listing_info: "property.status",
    listing_expired: "property.expired",
    listing_renewed: "property.renewed",
    listing_suspended: "property.suspended",
    inquiry: "inquiry.new",
    inquiry_reply: "inquiry.reply",
    inquiry_message: "inquiry.message",
    inquiry_closed: "inquiry.closed",
    inquiry_reopened: "inquiry.reopened",
    content_request: "admin.video",
    content_request_user: "video.new",
    content_status: "video.updated",
    account_welcome: "account.welcome",
    account_status: "account.status",
    account_security: "account.security",
    admin_registration: "admin.registration",
    admin_email_failed: "admin.email_failed",
    admin_sms_failed: "admin.sms_failed",
    post_submitted: "property.submitted",
    post_review: "admin.property",
    post_approved: "property.approved",
    post_rejected: "property.rejected",
    post_expired: "property.expired",
    business_submitted: "property.submitted",
    business_review: "admin.property",
    business_approved: "property.approved",
    business_rejected: "property.rejected",
    sponsored_on: "property.status",
    sponsored_expired: "property.expired",
  };
  return map[type] || "";
}

export function categoryForType(type: string) {
  const event = eventForType(type);
  if (event.startsWith("account.")) return "account";
  if (event.startsWith("property.") || type.startsWith("listing_") || type.startsWith("post_") || type.startsWith("business_") || type.startsWith("sponsored_")) return "property";
  if (type === "inquiry_reply" || type === "inquiry_message") return "message";
  if (event.startsWith("inquiry.") || type.startsWith("inquiry")) return "inquiry";
  if (event.startsWith("video.") || type.startsWith("content_")) return "video";
  return "system";
}

export function templateVarsFromNotice(vars: Record<string, string | number> | undefined, link?: string) {
  const source = vars || {};
  const text = (key: string) => (source[key] == null ? "" : String(source[key]));
  const site = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
  const path = link && link.startsWith("/") ? `${site}${link}` : "";
  return {
    user_name: text("name") || text("user_name"),
    owner_name: text("owner") || text("owner_name") || text("name"),
    property_title: text("title") || text("property_title"),
    property_url: text("property_url") || path,
    inquiry_reference: text("reference") || text("inquiry_reference"),
    message_preview: text("preview") || text("message_preview"),
    expiry_date: text("date") || text("expiry_date") || text("days"),
    request_reference: text("code") || text("request_reference"),
    reason: text("reason"),
    status: text("status"),
    recipient: text("recipient"),
  };
}
