import { Prisma, type AdPlacement, type SponsoredTarget } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import { parseBody, sponsorshipSchema } from "@/lib/validators";
import type { SessionUser } from "@/lib/types";
import { requirePermission } from "@/server/access";
import { audit } from "@/server/audit";
import { notify } from "@/server/notify";
import { expireIfDue } from "@/server/expire";
import { formatDate } from "@/lib/format";
import { getAllSettings } from "@/server/settings";
import { listingTerms, pastDue } from "@/server/listing-term";

async function assertApproved(targetType: SponsoredTarget, targetId: string) {
  if (targetType === "PROPERTY") {
    const row = await prisma.property.findFirst({ where: { id: targetId, deletedAt: null, status: "APPROVED" }, select: { id: true, title: true, ownerId: true, slug: true, expiresAt: true } });
    const terms = await listingTerms();
    if (!row || pastDue(row.expiresAt, terms.enabled)) throw new AppError(400, "Only an approved property can be sponsored", "VALIDATION");
    return { title: row.title, ownerId: row.ownerId, link: `/property/${row.slug}` };
  }
  if (targetType === "BUSINESS") {
    const row = await prisma.business.findFirst({ where: { id: targetId, deletedAt: null, status: "APPROVED" }, select: { id: true, name: true, ownerId: true, slug: true } });
    if (!row) throw new AppError(400, "Only an approved business can be sponsored", "VALIDATION");
    return { title: row.name, ownerId: row.ownerId, link: `/business/${row.slug}` };
  }
  const row = await prisma.businessPost.findFirst({
    where: { id: targetId, deletedAt: null, status: "APPROVED", business: { status: "APPROVED", deletedAt: null } },
    select: { id: true, title: true, authorId: true, slug: true },
  });
  if (!row) throw new AppError(400, "Only an approved promotion can be sponsored", "VALIDATION");
  return { title: row.title, ownerId: row.authorId, link: `/offers/${row.slug}` };
}

export async function createSponsorship(actor: SessionUser, raw: unknown) {
  const user = requirePermission(actor, "ads.manage");
  const input = parseBody(sponsorshipSchema, raw);
  const target = await assertApproved(input.targetType, input.targetId);
  const start = new Date(input.startDate);
  const end = new Date(input.endDate);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
    throw new AppError(422, "Choose a valid start and end date", "VALIDATION");
  }
  const overlap = await prisma.sponsoredContent.findFirst({
    where: { targetType: input.targetType, targetId: input.targetId, placement: input.placement, isActive: true, endDate: { gt: new Date() } },
  });
  if (overlap) throw new AppError(409, "This item already has an active sponsorship in that placement", "CONFLICT");
  const row = await prisma.sponsoredContent.create({
    data: {
      targetType: input.targetType,
      targetId: input.targetId,
      placement: input.placement,
      priority: input.priority,
      startDate: start,
      endDate: end,
      isActive: input.isActive,
      createdById: user.id,
    },
  });
  await audit(user.id, "sponsored.create", "sponsored_content", row.id, input);
  if (input.isActive) {
    const settings = await getAllSettings();
    await notify(target.ownerId, {
      type: "sponsored_on",
      titleKey: "notify.sponsoredOn.title",
      bodyKey: "notify.sponsoredOn.body",
      vars: { title: target.title, date: formatDate(end, "en", settings.timezone || "Asia/Kathmandu") },
      link: target.link,
    });
  }
  return row;
}

export async function updateSponsorship(actor: SessionUser, id: string, raw: unknown) {
  const user = requirePermission(actor, "ads.manage");
  const existing = await prisma.sponsoredContent.findUnique({ where: { id } });
  if (!existing) throw new AppError(404, "Not found", "NOT_FOUND");
  const input = parseBody(sponsorshipSchema, raw);
  await assertApproved(input.targetType, input.targetId);
  const start = new Date(input.startDate);
  const end = new Date(input.endDate);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
    throw new AppError(422, "Choose a valid start and end date", "VALIDATION");
  }
  const row = await prisma.sponsoredContent.update({
    where: { id },
    data: {
      targetType: input.targetType,
      targetId: input.targetId,
      placement: input.placement,
      priority: input.priority,
      startDate: start,
      endDate: end,
      isActive: input.isActive,
    },
  });
  await audit(user.id, "sponsored.update", "sponsored_content", id, { isActive: input.isActive, priority: input.priority });
  return row;
}

export async function listSponsorships(filters: { placement?: AdPlacement; active?: boolean } = {}) {
  await expireIfDue();
  const where: Prisma.SponsoredContentWhereInput = {};
  if (filters.placement) where.placement = filters.placement;
  if (filters.active) {
    const now = new Date();
    where.isActive = true;
    where.startDate = { lte: now };
    where.endDate = { gt: now };
  }
  return prisma.sponsoredContent.findMany({ where, orderBy: [{ priority: "asc" }, { createdAt: "desc" }], take: 200 });
}

export async function trackSponsored(id: string, type: "ad_impression" | "ad_click") {
  const row = await prisma.sponsoredContent.findFirst({ where: { id, isActive: true, startDate: { lte: new Date() }, endDate: { gt: new Date() } } });
  if (!row) return { ok: false };
  await prisma.sponsoredContent.update({
    where: { id },
    data: type === "ad_click" ? { clicks: { increment: 1 } } : { impressions: { increment: 1 } },
  });
  await prisma.analyticsEvent.create({ data: { type, targetType: row.targetType, targetId: row.targetId, meta: id } });
  return { ok: true };
}

export async function approvedOptions() {
  const [properties, businesses, posts] = await Promise.all([
    prisma.property.findMany({ where: { status: "APPROVED", deletedAt: null }, select: { id: true, title: true }, orderBy: { createdAt: "desc" }, take: 100 }),
    prisma.business.findMany({ where: { status: "APPROVED", deletedAt: null }, select: { id: true, name: true }, orderBy: { createdAt: "desc" }, take: 100 }),
    prisma.businessPost.findMany({ where: { status: "APPROVED", deletedAt: null }, select: { id: true, title: true }, orderBy: { createdAt: "desc" }, take: 100 }),
  ]);
  return {
    properties: properties.map((item) => ({ id: item.id, label: item.title })),
    businesses: businesses.map((item) => ({ id: item.id, label: item.name })),
    posts: posts.map((item) => ({ id: item.id, label: item.title })),
  };
}
