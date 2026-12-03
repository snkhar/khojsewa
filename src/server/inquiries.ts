import type { InquiryContact, InquiryStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import { rateLimit } from "@/lib/rate-limit";
import { parseBody, inquirySchema, inquiryMessageSchema, inquiryStatusSchema } from "@/lib/validators";
import type { SessionUser } from "@/lib/types";
import { requireUser } from "@/server/access";
import { audit } from "@/server/audit";
import { notify } from "@/server/notify";
import { listingTerms, pastDue } from "@/server/listing-term";

const PAGE = 20;
const OPEN: InquiryStatus[] = ["NEW", "IN_PROGRESS", "RESPONDED"];

const cardInclude = {
  property: {
    select: {
      id: true,
      slug: true,
      title: true,
      price: true,
      currency: true,
      listingType: true,
      areaName: true,
      ownerId: true,
      city: { select: { name: true, nameNe: true } },
      images: { orderBy: [{ isCover: "desc" as const }, { sortOrder: "asc" as const }], take: 1, select: { url: true } },
      owner: { select: { name: true, avatarUrl: true } },
    },
  },
  user: { select: { name: true, avatarUrl: true } },
  messages: { orderBy: { createdAt: "desc" as const }, take: 1, select: { body: true, createdAt: true, senderId: true } },
} satisfies Prisma.PropertyInquiryInclude;

export type InquiryBox = "sent" | "received";

function reference() {
  const day = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const tail = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `KS${day}-${tail}`;
}

function digits(value: string) {
  return value.replace(/\D/g, "");
}

function assertProfile(user: SessionUser, input: { name?: string | null; email?: string; phone?: string | null }) {
  if (input.name && input.name !== user.name) throw new AppError(422, "Use the name on your account", "VALIDATION");
  if (input.email && input.email.toLowerCase() !== user.email.toLowerCase()) throw new AppError(422, "Use the email on your account", "VALIDATION");
  if (input.phone && user.phone && digits(input.phone) !== digits(user.phone)) throw new AppError(422, "Use the phone number on your account", "VALIDATION");
}

async function liveProperty(id: string) {
  const terms = await listingTerms();
  const property = await prisma.property.findFirst({ where: { id, deletedAt: null, status: "APPROVED" }, select: { id: true, ownerId: true, title: true, slug: true, expiresAt: true } });
  if (!property || pastDue(property.expiresAt, terms.enabled)) return null;
  return property;
}

async function loadThread(id: string) {
  return prisma.propertyInquiry.findUnique({
    where: { id },
    include: {
      property: { select: { id: true, ownerId: true, title: true, slug: true, status: true, deletedAt: true } },
      user: { select: { id: true, name: true } },
    },
  });
}

function isParticipant(row: { userId: string; property: { ownerId: string } }, userId: string) {
  return row.userId === userId || row.property.ownerId === userId;
}

export async function createInquiry(actor: SessionUser | null, raw: unknown) {
  const user = requireUser(actor);
  const input = parseBody(inquirySchema, raw);
  if (!(await rateLimit(`inquiry:${user.id}`, 12, 60 * 60 * 1000))) throw new AppError(429, "Too many inquiries", "RATE_LIMITED");
  assertProfile(user, { ...input, email: typeof input.email === "string" ? input.email : undefined });
  const property = await liveProperty(input.propertyId);
  if (!property) throw new AppError(404, "Not found", "NOT_FOUND");
  if (property.ownerId === user.id) throw new AppError(400, "You already own this listing", "VALIDATION");
  const preferred = (input.preferredContact || "MESSAGES") as InquiryContact;
  const open = await prisma.propertyInquiry.findFirst({
    where: { propertyId: property.id, userId: user.id, status: { not: "CLOSED" } },
    include: { messages: { orderBy: { createdAt: "desc" }, take: 1 } },
  });
  if (open) {
    const last = open.messages[0];
    if (last && last.senderId === user.id && last.body === input.message && Date.now() - last.createdAt.getTime() < 120_000) {
      throw new AppError(409, "This inquiry was just sent", "DUPLICATE");
    }
    await prisma.$transaction([
      prisma.inquiryMessage.create({ data: { inquiryId: open.id, senderId: user.id, body: input.message } }),
      prisma.propertyInquiry.update({ where: { id: open.id }, data: { status: open.status === "RESPONDED" ? "IN_PROGRESS" : open.status, preferredContact: preferred } }),
    ]);
    await notify(property.ownerId, inquiryNotice("inquiry_message", user.name, property, open.reference, input.message, `/dashboard/inquiries?box=received&id=${open.id}`));
    return { id: open.id, reference: open.reference, continued: true };
  }
  let created: { id: string; reference: string } | null = null;
  for (let attempt = 0; attempt < 5 && !created; attempt += 1) {
    try {
      created = await prisma.$transaction(async (tx) => {
        const row = await tx.propertyInquiry.create({
          data: {
            propertyId: property.id,
            userId: user.id,
            message: input.message,
            reference: reference(),
            preferredContact: preferred,
            status: "NEW",
          },
        });
        await tx.inquiryMessage.create({ data: { inquiryId: row.id, senderId: user.id, body: input.message } });
        return { id: row.id, reference: row.reference };
      });
    } catch (error) {
      if (attempt === 4) throw error;
    }
  }
  if (!created) throw new AppError(500, "Could not save the inquiry", "SERVER");
  await notify(property.ownerId, inquiryNotice("inquiry", user.name, property, created.reference, input.message, `/dashboard/inquiries?box=received&id=${created.id}`));
  return { id: created.id, reference: created.reference, continued: false };
}

export async function sendInquiryMessage(actor: SessionUser | null, id: string, raw: unknown) {
  const user = requireUser(actor);
  const input = parseBody(inquiryMessageSchema, raw);
  if (!(await rateLimit(`inquiry-msg:${user.id}`, 40, 60 * 60 * 1000))) throw new AppError(429, "Too many messages", "RATE_LIMITED");
  const row = await loadThread(id);
  if (!row || row.property.deletedAt || !isParticipant(row, user.id)) throw new AppError(404, "Not found", "NOT_FOUND");
  if (row.status === "CLOSED") throw new AppError(400, "This inquiry is closed", "VALIDATION");
  const last = await prisma.inquiryMessage.findFirst({ where: { inquiryId: id, senderId: user.id }, orderBy: { createdAt: "desc" } });
  if (last && last.body === input.message && Date.now() - last.createdAt.getTime() < 30_000) {
    throw new AppError(409, "This message was just sent", "DUPLICATE");
  }
  const owner = row.property.ownerId === user.id;
  const nextStatus: InquiryStatus = owner ? "RESPONDED" : row.status === "RESPONDED" ? "IN_PROGRESS" : row.status;
  await prisma.$transaction([
    prisma.inquiryMessage.create({ data: { inquiryId: id, senderId: user.id, body: input.message } }),
    prisma.propertyInquiry.update({ where: { id }, data: { status: nextStatus } }),
  ]);
  const recipient = owner ? row.userId : row.property.ownerId;
  const box = owner ? "sent" : "received";
  await notify(recipient, inquiryNotice(owner ? "inquiry_reply" : "inquiry_message", user.name, row.property, row.reference, input.message, `/dashboard/inquiries?box=${box}&id=${id}`));
  return { id };
}

export async function setInquiryStatus(actor: SessionUser | null, id: string, raw: unknown) {
  const user = requireUser(actor);
  const input = parseBody(inquiryStatusSchema, raw);
  const row = await loadThread(id);
  if (!row || !isParticipant(row, user.id)) throw new AppError(404, "Not found", "NOT_FOUND");
  await prisma.propertyInquiry.update({
    where: { id },
    data: input.status === "CLOSED" ? { status: "CLOSED", closedAt: new Date() } : { status: "IN_PROGRESS", closedAt: null },
  });
  const other = row.userId === user.id ? row.property.ownerId : row.userId;
  const closed = input.status === "CLOSED";
  await notify(other, inquiryNotice(closed ? "inquiry_closed" : "inquiry_reopened", user.name, row.property, row.reference, "", `/dashboard/inquiries?id=${id}`));
  return { id, status: input.status };
}

function inquiryNotice(type: string, name: string, property: { title: string; slug: string }, reference: string, preview: string, link: string) {
  const opened = type === "inquiry_reopened";
  const closed = type === "inquiry_closed";
  const reply = type === "inquiry_reply";
  return {
    type,
    titleKey: closed ? "notify.inquiryClosed.title" : opened ? "notify.inquiryReopened.title" : reply ? "notify.inquiryReply.title" : "notify.inquiry.title",
    bodyKey: closed ? "notify.inquiryClosed.body" : opened ? "notify.inquiryReopened.body" : reply ? "notify.inquiryReply.body" : "notify.inquiry.body",
    vars: { name, title: property.title },
    link,
    templateVars: {
      user_name: name,
      owner_name: name,
      property_title: property.title,
      property_url: `${(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "")}/property/${property.slug}`,
      inquiry_reference: reference,
      message_preview: preview.slice(0, 160),
    },
  };
}

export async function markInquiryRead(actor: SessionUser | null, id: string) {
  const user = requireUser(actor);
  const row = await loadThread(id);
  if (!row || !isParticipant(row, user.id)) throw new AppError(404, "Not found", "NOT_FOUND");
  await prisma.inquiryMessage.updateMany({ where: { inquiryId: id, senderId: { not: user.id }, readAt: null }, data: { readAt: new Date() } });
  return { id };
}

function boxWhere(userId: string, box: InquiryBox): Prisma.PropertyInquiryWhereInput {
  return box === "received" ? { property: { ownerId: userId } } : { userId };
}

export async function listInquiries(actor: SessionUser | null, query: { box?: string; filter?: string; q?: string; page?: string }) {
  const user = requireUser(actor);
  const box: InquiryBox = query.box === "received" ? "received" : "sent";
  const page = Math.max(1, Number(query.page) || 1);
  const q = (query.q || "").trim().slice(0, 80);
  const filter = query.filter || "all";
  const where: Prisma.PropertyInquiryWhereInput = { ...boxWhere(user.id, box) };
  if (filter === "closed") where.status = "CLOSED";
  else if (filter === "active") where.status = { in: OPEN };
  else if (filter === "responded") where.status = "RESPONDED";
  else if (filter === "unread" || filter === "replies") {
    where.messages = { some: { senderId: { not: user.id }, readAt: null } };
  }
  if (q) {
    where.OR = [
      { reference: { contains: q } },
      { property: { title: { contains: q } } },
      { user: { name: { contains: q } } },
      { property: { owner: { name: { contains: q } } } },
    ];
  }
  const [total, rows] = await Promise.all([
    prisma.propertyInquiry.count({ where }),
    prisma.propertyInquiry.findMany({ where, include: cardInclude, orderBy: { updatedAt: "desc" }, skip: (page - 1) * PAGE, take: PAGE }),
  ]);
  const ids = rows.map((row) => row.id);
  const unread = ids.length
    ? await prisma.inquiryMessage.groupBy({ by: ["inquiryId"], where: { inquiryId: { in: ids }, senderId: { not: user.id }, readAt: null }, _count: { _all: true } })
    : [];
  const unreadMap = new Map(unread.map((row) => [row.inquiryId, row._count._all]));
  return {
    box,
    page,
    pageCount: Math.max(1, Math.ceil(total / PAGE)),
    total,
    items: rows.map((row) => ({
      id: row.id,
      reference: row.reference,
      status: row.status,
      preferredContact: row.preferredContact,
      updatedAt: row.updatedAt,
      unread: unreadMap.get(row.id) || 0,
      preview: row.messages[0]?.body || row.message,
      property: {
        slug: row.property.slug,
        title: row.property.title,
        price: Number(row.property.price),
        currency: row.property.currency,
        listingType: row.property.listingType,
        areaName: row.property.areaName,
        cityName: row.property.city?.name || "",
        cityNameNe: row.property.city?.nameNe || "",
        image: row.property.images[0]?.url || null,
      },
      person: box === "received"
        ? { name: row.user.name, avatarUrl: row.user.avatarUrl }
        : { name: row.property.owner.name, avatarUrl: row.property.owner.avatarUrl },
    })),
  };
}

export async function getInquiry(actor: SessionUser | null, id: string) {
  const user = requireUser(actor);
  const row = await prisma.propertyInquiry.findUnique({
    where: { id },
    include: {
      property: cardInclude.property,
      user: cardInclude.user,
      messages: { orderBy: { createdAt: "asc" }, select: { id: true, body: true, createdAt: true, senderId: true, readAt: true } },
    },
  });
  if (!row || !isParticipant(row, user.id)) throw new AppError(404, "Not found", "NOT_FOUND");
  const mine = row.userId === user.id;
  return {
    id: row.id,
    reference: row.reference,
    status: row.status,
    preferredContact: row.preferredContact,
    property: {
      slug: row.property.slug,
      title: row.property.title,
      price: Number(row.property.price),
      currency: row.property.currency,
      listingType: row.property.listingType,
      areaName: row.property.areaName,
      cityName: row.property.city?.name || "",
      cityNameNe: row.property.city?.nameNe || "",
      image: row.property.images[0]?.url || null,
    },
    person: mine
      ? { name: row.property.owner.name, avatarUrl: row.property.owner.avatarUrl }
      : { name: row.user.name, avatarUrl: row.user.avatarUrl },
    messages: row.messages.map((message) => ({
      id: message.id,
      body: message.body,
      createdAt: message.createdAt,
      mine: message.senderId === user.id,
      read: Boolean(message.readAt) || message.senderId === user.id,
    })),
  };
}

export async function inquiryUnread(userId: string, box: InquiryBox) {
  return prisma.inquiryMessage.count({
    where: {
      senderId: { not: userId },
      readAt: null,
      inquiry: boxWhere(userId, box),
    },
  });
}

export async function listAdminInquiries(actor: SessionUser | null, query: { q?: string; status?: string; from?: string; to?: string; page?: string }) {
  const user = requireUser(actor);
  if (!user.permissions.includes("properties.review") && !user.permissions.includes("reports.manage")) throw new AppError(403, "Not allowed", "FORBIDDEN");
  const page = Math.max(1, Number(query.page) || 1);
  const q = (query.q || "").trim().slice(0, 80);
  const statuses: InquiryStatus[] = ["NEW", "IN_PROGRESS", "RESPONDED", "CLOSED"];
  const status = statuses.includes(query.status as InquiryStatus) ? query.status as InquiryStatus : undefined;
  const where: Prisma.PropertyInquiryWhereInput = {};
  if (status) where.status = status;
  const from = query.from ? new Date(query.from) : null;
  const to = query.to ? new Date(query.to) : null;
  if (from && !Number.isNaN(from.getTime())) where.createdAt = { gte: from };
  if (to && !Number.isNaN(to.getTime())) where.createdAt = { ...(where.createdAt as object), lte: new Date(to.getTime() + 86_400_000) };
  if (q) {
    where.OR = [
      { reference: { contains: q } },
      { property: { title: { contains: q } } },
      { user: { name: { contains: q } } },
      { property: { owner: { name: { contains: q } } } },
    ];
  }
  const [total, rows] = await Promise.all([
    prisma.propertyInquiry.count({ where }),
    prisma.propertyInquiry.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      skip: (page - 1) * PAGE,
      take: PAGE,
      select: {
        id: true,
        reference: true,
        status: true,
        flagged: true,
        createdAt: true,
        updatedAt: true,
        property: { select: { title: true, slug: true } },
        user: { select: { name: true } },
      },
    }),
  ]);
  const owners = rows.length
    ? await prisma.propertyInquiry.findMany({ where: { id: { in: rows.map((row) => row.id) } }, select: { id: true, property: { select: { owner: { select: { name: true } } } } } })
    : [];
  const ownerName = new Map(owners.map((row) => [row.id, row.property.owner.name]));
  return { page, pageCount: Math.max(1, Math.ceil(total / PAGE)), total, items: rows.map((row) => ({ ...row, ownerName: ownerName.get(row.id) || "" })) };
}

export async function adminInquiry(actor: SessionUser | null, id: string) {
  const user = requireUser(actor);
  if (!user.permissions.includes("properties.review") && !user.permissions.includes("reports.manage")) throw new AppError(403, "Not allowed", "FORBIDDEN");
  const row = await prisma.propertyInquiry.findUnique({
    where: { id },
    include: {
      property: { select: { title: true, slug: true, owner: { select: { name: true } } } },
      user: { select: { name: true } },
      messages: { orderBy: { createdAt: "asc" }, select: { id: true, body: true, createdAt: true, sender: { select: { name: true } } } },
    },
  });
  if (!row) throw new AppError(404, "Not found", "NOT_FOUND");
  await audit(user.id, "inquiry.view", "property_inquiry", id);
  return row;
}

export async function moderateInquiry(actor: SessionUser | null, id: string, action: "close" | "reopen" | "flag") {
  const user = requireUser(actor);
  if (!user.permissions.includes("properties.review") && !user.permissions.includes("reports.manage")) throw new AppError(403, "Not allowed", "FORBIDDEN");
  const row = await prisma.propertyInquiry.findUnique({ where: { id }, select: { id: true } });
  if (!row) throw new AppError(404, "Not found", "NOT_FOUND");
  if (action === "flag") await prisma.propertyInquiry.update({ where: { id }, data: { flagged: true } });
  if (action === "close") await prisma.propertyInquiry.update({ where: { id }, data: { status: "CLOSED", closedAt: new Date() } });
  if (action === "reopen") await prisma.propertyInquiry.update({ where: { id }, data: { status: "IN_PROGRESS", closedAt: null } });
  await audit(user.id, `inquiry.${action}`, "property_inquiry", id);
  return { id };
}
