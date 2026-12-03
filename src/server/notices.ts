import type { Prisma } from "@prisma/client";

export function notificationWhere(userId: string, category?: string, box?: string, q?: string): Prisma.NotificationWhereInput {
  const filters: Prisma.NotificationWhereInput[] = [{ userId, dismissedAt: null }];
  if (box === "unread") filters.push({ readAt: null });
  if (box === "read") filters.push({ readAt: { not: null } });
  if (q) filters.push({ OR: [{ title: { contains: q } }, { body: { contains: q } }, { type: { contains: q } }] });
  if (category === "account") filters.push({ type: { in: ["account_welcome", "account_status", "account_security"] } });
  if (category === "property") filters.push({ OR: ["listing_", "post_", "business_", "sponsored_"].map((prefix) => ({ type: { startsWith: prefix } })) });
  if (category === "message") filters.push({ type: { in: ["inquiry_reply", "inquiry_message"] } });
  if (category === "inquiry") filters.push({ type: { in: ["inquiry", "inquiry_closed", "inquiry_reopened"] } });
  if (category === "video") filters.push({ type: { startsWith: "content_" } });
  if (category === "system") filters.push({ type: { startsWith: "admin_" } });
  return { AND: filters };
}
