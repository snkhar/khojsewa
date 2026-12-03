import type { Prisma } from "@prisma/client";

export function notificationWhere(userId: string, category?: string): Prisma.NotificationWhereInput {
  const visible: Prisma.NotificationWhereInput = { userId, dismissedAt: null };
  if (category === "account") return { ...visible, type: { in: ["account_welcome", "account_status", "account_security"] } };
  if (category === "property") return { ...visible, OR: ["listing_", "post_", "business_", "sponsored_"].map((prefix) => ({ type: { startsWith: prefix } })) };
  if (category === "message") return { ...visible, type: { in: ["inquiry_reply", "inquiry_message"] } };
  if (category === "inquiry") return { ...visible, type: { in: ["inquiry", "inquiry_closed", "inquiry_reopened"] } };
  if (category === "video") return { ...visible, type: { startsWith: "content_" } };
  if (category === "system") return { ...visible, type: { startsWith: "admin_" } };
  return visible;
}
