import { Prisma, type ContentRequestStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import { contentRequestSchema, parseBody } from "@/lib/validators";
import type { SessionUser } from "@/lib/types";
import { requirePermission } from "@/server/access";
import { audit } from "@/server/audit";
import { notify, notifyAdmins } from "@/server/notify";
import { getPublicSettings } from "@/server/settings";
import { translate } from "@/i18n/translate";

const statuses: ContentRequestStatus[] = ["NEW", "CONTACT_PENDING", "CONTACTED", "DISCUSSION", "CONFIRMED", "PRODUCTION", "VIDEO_READY", "PUBLISHED", "COMPLETED", "CANCELLED"];

async function nextCode(prefix: string) {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const code = `${prefix}-V-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
    const exists = await prisma.contentServiceRequest.findUnique({ where: { requestCode: code }, select: { id: true } });
    if (!exists) return code;
  }
  throw new AppError(500, "Could not create a request id", "SERVER");
}

export async function createContentRequest(actor: SessionUser | null, raw: unknown, imageUrls: string[] = []) {
  const input = parseBody(contentRequestSchema, raw);
  const settings = await getPublicSettings(actor?.locale || "ne");
  if (actor) {
    const duplicate = await prisma.contentServiceRequest.findFirst({
      where: {
        userId: actor.id,
        businessName: input.businessName,
        phone: input.phone,
        category: input.category,
        createdAt: { gte: new Date(Date.now() - 2 * 60 * 1000) },
      },
      orderBy: { createdAt: "desc" },
    });
    if (duplicate) return serialize(duplicate);
  }
  const row = await prisma.contentServiceRequest.create({
    data: {
      requestCode: await nextCode(settings.requestPrefix),
      userId: actor?.id ?? null,
      businessName: input.businessName,
      contactName: input.contactName,
      phone: input.phone,
      whatsapp: input.whatsapp,
      category: input.category,
      location: input.location,
      offering: input.offering,
      videoStyle: input.videoStyle,
      message: input.message,
      preferredTime: input.preferredTime,
      imageUrls: imageUrls.length ? JSON.stringify(imageUrls) : null,
      currency: settings.currency,
      listedPrice: settings.videoPrice,
      status: "NEW",
    },
  });
  await notifyAdmins({
    type: "content_request",
    titleKey: "notify.requestReceived.title",
    bodyKey: "notify.requestReceived.body",
    vars: { name: input.businessName, code: row.requestCode },
    link: `/admin/content-requests/${row.id}`,
  });
  if (actor) {
    await notify(actor.id, {
      type: "content_request_user",
      titleKey: "notify.requestReceived.title",
      bodyKey: "notify.requestReceived.body",
      vars: { name: input.businessName, code: row.requestCode },
      link: "/dashboard/requests",
    });
  }
  return serialize(row);
}

export async function listContentRequests(actor: SessionUser, filters: { q?: string; status?: string; mine?: boolean }) {
  const where: Prisma.ContentServiceRequestWhereInput = {};
  if (filters.mine) {
    where.userId = actor.id;
  } else {
    requirePermission(actor, "content.manage");
  }
  if (filters.status && statuses.includes(filters.status as ContentRequestStatus)) where.status = filters.status as ContentRequestStatus;
  if (filters.q) {
    where.OR = [{ businessName: { contains: filters.q } }, { phone: { contains: filters.q } }, { requestCode: { contains: filters.q } }, { contactName: { contains: filters.q } }];
  }
  const rows = await prisma.contentServiceRequest.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 200,
    include: { user: { select: { email: true } } },
  });
  return rows.map((row) => serialize(row, !filters.mine, row.user?.email ?? null));
}

export async function getContentRequest(actor: SessionUser, id: string) {
  const row = await prisma.contentServiceRequest.findUnique({ where: { id }, include: { user: { select: { email: true } } } });
  if (!row) throw new AppError(404, "Not found", "NOT_FOUND");
  const staff = actor.permissions.includes("content.manage");
  if (!staff && row.userId !== actor.id) throw new AppError(403, "You cannot view this request", "FORBIDDEN");
  return serialize(row, staff, row.user?.email ?? null);
}

export async function updateContentRequest(actor: SessionUser, id: string, raw: Record<string, unknown>) {
  const user = requirePermission(actor, "content.manage");
  const existing = await prisma.contentServiceRequest.findUnique({ where: { id } });
  if (!existing) throw new AppError(404, "Not found", "NOT_FOUND");
  const status = typeof raw.status === "string" && statuses.includes(raw.status as ContentRequestStatus) ? (raw.status as ContentRequestStatus) : existing.status;
  const agreed = raw.agreedPrice == null || raw.agreedPrice === "" ? existing.agreedPrice : Number(raw.agreedPrice);
  if (raw.agreedPrice != null && raw.agreedPrice !== "" && !(Number(agreed) > 0)) throw new AppError(422, "Agreed price must be greater than zero", "VALIDATION");
  let assignedToId = existing.assignedToId;
  if (typeof raw.assignedToId === "string") {
    if (!raw.assignedToId) assignedToId = null;
    else {
      const member = await prisma.user.findFirst({ where: { id: raw.assignedToId, status: "ACTIVE", deletedAt: null } });
      if (!member) throw new AppError(422, "Choose a valid team member", "VALIDATION");
      assignedToId = member.id;
    }
  }
  const scheduledAt = typeof raw.scheduledAt === "string" && raw.scheduledAt ? new Date(raw.scheduledAt) : raw.scheduledAt === "" ? null : existing.scheduledAt;
  if (scheduledAt && Number.isNaN(scheduledAt.getTime())) throw new AppError(422, "Invalid production date", "VALIDATION");
  const published = typeof raw.publishedVideoUrl === "string" ? raw.publishedVideoUrl.trim() : existing.publishedVideoUrl;
  if (published && !/^https?:\/\//i.test(published)) throw new AppError(422, "Video link must start with http:// or https://", "VALIDATION");
  const row = await prisma.contentServiceRequest.update({
    where: { id },
    data: {
      status,
      internalNotes: typeof raw.internalNotes === "string" ? raw.internalNotes.slice(0, 8000) : existing.internalNotes,
      agreedPrice: agreed,
      assignedToId,
      scheduledAt,
      publishedVideoUrl: published || null,
    },
  });
  await audit(user.id, "content.update", "content_service_request", id, { status });
  if (existing.userId && status !== existing.status) {
    const owner = await prisma.user.findUnique({ where: { id: existing.userId }, select: { locale: true } });
    await notify(existing.userId, {
      type: "content_status",
      titleKey: "notify.requestUpdate.title",
      bodyKey: "notify.requestUpdate.body",
      vars: { code: row.requestCode, status: translate(owner?.locale || "ne", `status.${status}`) },
      link: "/dashboard/requests",
    });
  }
  return serialize(row, true);
}

function serialize(row: {
  id: string;
  requestCode: string;
  userId: string | null;
  businessName: string;
  contactName: string;
  phone: string;
  whatsapp: string | null;
  category: string;
  location: string;
  offering: string;
  videoStyle: string | null;
  message: string | null;
  preferredTime: string | null;
  imageUrls: string | null;
  currency: string;
  listedPrice: Prisma.Decimal;
  agreedPrice: Prisma.Decimal | null;
  status: ContentRequestStatus;
  internalNotes: string | null;
  assignedToId: string | null;
  scheduledAt: Date | null;
  publishedVideoUrl: string | null;
  createdAt: Date;
  updatedAt: Date;
}, staff = false, contactEmail: string | null = null) {
  return {
    id: row.id,
    requestCode: row.requestCode,
    userId: row.userId,
    businessName: row.businessName,
    contactName: row.contactName,
    contactEmail: staff ? contactEmail : null,
    phone: row.phone,
    whatsapp: row.whatsapp,
    category: row.category,
    location: row.location,
    offering: row.offering,
    videoStyle: row.videoStyle,
    message: row.message,
    preferredTime: row.preferredTime,
    imageUrls: row.imageUrls ? (JSON.parse(row.imageUrls) as string[]) : [],
    currency: row.currency,
    listedPrice: Number(row.listedPrice),
    agreedPrice: row.agreedPrice == null ? null : Number(row.agreedPrice),
    status: row.status,
    internalNotes: staff ? row.internalNotes : null,
    assignedToId: staff ? row.assignedToId : null,
    scheduledAt: row.scheduledAt ? row.scheduledAt.toISOString().slice(0, 10) : null,
    publishedVideoUrl: row.publishedVideoUrl,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}
