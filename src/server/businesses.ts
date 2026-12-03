import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import { makeSlug } from "@/lib/sanitize";
import { excerpt } from "@/lib/format";
import { businessSchema, parseBody, reviewSchema } from "@/lib/validators";
import type { CardBusiness, SessionUser } from "@/lib/types";
import { ownsOrStaff, requirePermission, requireUser } from "@/server/access";
import { audit } from "@/server/audit";
import { notify, notifyAdmins } from "@/server/notify";
import { nextOwnerStatus } from "@/server/workflow";
import { expireIfDue } from "@/server/expire";
import { removeUpload } from "@/lib/uploads";

const include = {
  category: true,
  province: true,
  district: true,
  city: true,
} satisfies Prisma.BusinessInclude;

type Row = Prisma.BusinessGetPayload<{ include: typeof include }>;

function place(row?: { id: string; name: string; nameNe: string } | null) {
  return row ? { id: row.id, name: row.name, nameNe: row.nameNe } : null;
}

export function toBusinessCard(row: Row, sponsoredId: string | null = null, reveal = false): CardBusiness {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: excerpt(row.description, 180),
    phone: reveal ? row.phone : null,
    logoUrl: row.logoUrl,
    coverUrl: row.coverUrl,
    isFeatured: row.isFeatured,
    isSponsored: Boolean(sponsoredId),
    sponsoredId,
    latitude: row.latitude,
    longitude: row.longitude,
    category: { nameEn: row.category.nameEn, nameNe: row.category.nameNe, slug: row.category.slug },
    city: place(row.city),
    status: row.status,
    rejectionReason: reveal ? row.rejectionReason : null,
  };
}

export type BusinessDetail = CardBusiness & {
  description: string;
  whatsapp: string | null;
  website: string | null;
  facebook: string | null;
  instagram: string | null;
  address: string | null;
  openingHours: string | null;
  province: CardBusiness["city"];
  district: CardBusiness["city"];
  exactLocation: boolean;
  ownerId: string;
  adminNote: string | null;
  viewCount: number;
  categoryId: string;
  provinceId: string | null;
  districtId: string | null;
  cityId: string | null;
};

export function toBusinessDetail(row: Row, viewer: SessionUser | null, sponsoredId: string | null = null): BusinessDetail {
  const reveal = Boolean(viewer && (viewer.id === row.ownerId || viewer.permissions.includes("businesses.review")));
  return {
    ...toBusinessCard(row, sponsoredId, reveal),
    description: row.description,
    phone: row.status === "APPROVED" || reveal ? row.phone : null,
    whatsapp: row.status === "APPROVED" || reveal ? row.whatsapp : null,
    website: row.website,
    facebook: row.facebook,
    instagram: row.instagram,
    address: row.address,
    openingHours: row.openingHours,
    province: place(row.province),
    district: place(row.district),
    exactLocation: row.exactLocation,
    ownerId: row.ownerId,
    adminNote: reveal ? row.adminNote : null,
    viewCount: row.viewCount,
    categoryId: row.categoryId,
    provinceId: row.provinceId,
    districtId: row.districtId,
    cityId: row.cityId,
  };
}

async function sponsoredMap(ids: string[]) {
  if (!ids.length) return new Map<string, string>();
  const now = new Date();
  const rows = await prisma.sponsoredContent.findMany({
    where: { targetType: "BUSINESS", targetId: { in: ids }, isActive: true, startDate: { lte: now }, endDate: { gt: now } },
    select: { id: true, targetId: true },
  });
  return new Map(rows.map((row) => [row.targetId, row.id]));
}

async function uniqueSlug(name: string) {
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const slug = makeSlug(name);
    const exists = await prisma.business.findUnique({ where: { slug }, select: { id: true } });
    if (!exists) return slug;
  }
  return makeSlug(name);
}

async function resolvePin(cityId?: string | null, latitude?: number | null, longitude?: number | null) {
  if (latitude != null && longitude != null) return { latitude, longitude, exactLocation: true };
  if (cityId) {
    const city = await prisma.location.findUnique({ where: { id: cityId } });
    if (city?.latitude != null && city.longitude != null) return { latitude: city.latitude, longitude: city.longitude, exactLocation: false };
  }
  return { latitude: null, longitude: null, exactLocation: false };
}

export async function listBusinesses(filters: {
  q?: string;
  category?: string;
  cityId?: string;
  provinceId?: string;
  featured?: boolean;
  sort?: string;
  page?: number;
  pageSize?: number;
  ownerId?: string;
  status?: string;
  publicOnly?: boolean;
  lat?: number;
  lng?: number;
  recordSearch?: boolean;
}) {
  await expireIfDue();
  const page = Math.max(1, filters.page ?? 1);
  const pageSize = Math.min(48, filters.pageSize ?? 12);
  const where: Prisma.BusinessWhereInput = { deletedAt: null };
  if (!filters.ownerId && !filters.status && filters.publicOnly !== false) where.status = "APPROVED";
  if (filters.status) where.status = filters.status as Prisma.EnumListingStatusFilter["equals"];
  if (filters.ownerId) where.ownerId = filters.ownerId;
  if (filters.category) where.category = { slug: filters.category };
  if (filters.cityId) where.cityId = filters.cityId;
  if (filters.provinceId) where.provinceId = filters.provinceId;
  if (filters.featured) where.isFeatured = true;
  if (filters.q) where.OR = [{ name: { contains: filters.q } }, { description: { contains: filters.q } }, { address: { contains: filters.q } }];
  if (filters.lat != null && filters.lng != null) {
    where.latitude = { gte: filters.lat - 0.15, lte: filters.lat + 0.15 };
    where.longitude = { gte: filters.lng - 0.15, lte: filters.lng + 0.15 };
  }
  const orderBy: Prisma.BusinessOrderByWithRelationInput[] =
    filters.sort === "popular" ? [{ viewCount: "desc" }] : filters.sort === "featured" ? [{ isFeatured: "desc" }, { createdAt: "desc" }] : [{ createdAt: "desc" }];
  const [total, rows] = await Promise.all([
    prisma.business.count({ where }),
    prisma.business.findMany({ where, include, orderBy, skip: (page - 1) * pageSize, take: pageSize }),
  ]);
  const sponsored = await sponsoredMap(rows.map((row) => row.id));
  if (filters.recordSearch && (filters.q || filters.cityId || filters.lat != null)) {
    await prisma.analyticsEvent.create({
      data: { type: "search", targetType: "business", meta: JSON.stringify({ q: filters.q ?? "", cityId: filters.cityId ?? "", category: filters.category ?? "" }) },
    });
  }
  const reveal = Boolean(filters.ownerId || filters.status);
  return { items: rows.map((row) => toBusinessCard(row, sponsored.get(row.id) ?? null, reveal)), page, pageSize, total, pageCount: Math.max(1, Math.ceil(total / pageSize)) };
}

export async function createBusiness(actor: SessionUser, raw: unknown) {
  const user = requireUser(actor);
  const input = parseBody(businessSchema, raw);
  const category = await prisma.businessCategory.findFirst({ where: { id: input.categoryId, isActive: true } });
  if (!category) throw new AppError(422, "Choose a valid category", "VALIDATION");
  const status = input.intent === "draft" ? "DRAFT" : "PENDING";
  const row = await prisma.business.create({
    data: {
      ownerId: user.id,
      categoryId: category.id,
      name: input.name,
      slug: await uniqueSlug(input.name),
      description: input.description,
      phone: input.phone,
      whatsapp: input.whatsapp,
      website: input.website,
      facebook: input.facebook,
      instagram: input.instagram,
      address: input.address,
      provinceId: input.provinceId || null,
      districtId: input.districtId || null,
      cityId: input.cityId || null,
      ...(await resolvePin(input.cityId, input.latitude, input.longitude)),
      openingHours: input.openingHours,
      status,
    },
    include,
  });
  if (user.role === "user") {
    const businessRole = await prisma.role.findUnique({ where: { key: "business_owner" } });
    if (businessRole) await prisma.user.update({ where: { id: user.id }, data: { roleId: businessRole.id } });
  }
  if (status === "PENDING") {
    await notify(user.id, { type: "business_submitted", titleKey: "notify.listingSubmitted.title", bodyKey: "notify.listingSubmitted.body", vars: { title: row.name }, link: "/dashboard/businesses" });
    await notifyAdmins({ type: "business_review", titleKey: "notify.adminListing.title", bodyKey: "notify.adminListing.body", vars: { name: user.name, title: row.name }, link: "/admin/businesses" });
  }
  return toBusinessDetail(row, user);
}

export async function updateBusiness(actor: SessionUser, id: string, raw: unknown) {
  const user = requireUser(actor);
  const input = parseBody(businessSchema, raw);
  const existing = await prisma.business.findFirst({ where: { id, deletedAt: null } });
  if (!existing) throw new AppError(404, "Not found", "NOT_FOUND");
  const staff = user.permissions.includes("businesses.review");
  ownsOrStaff(user, existing.ownerId, "businesses.review");
  const category = await prisma.businessCategory.findFirst({ where: { id: input.categoryId, isActive: true } });
  if (!category) throw new AppError(422, "Choose a valid category", "VALIDATION");
  const status = nextOwnerStatus(existing.status, input.intent, staff);
  const row = await prisma.business.update({
    where: { id },
    data: {
      categoryId: category.id,
      name: input.name,
      description: input.description,
      phone: input.phone,
      whatsapp: input.whatsapp,
      website: input.website,
      facebook: input.facebook,
      instagram: input.instagram,
      address: input.address,
      provinceId: input.provinceId || null,
      districtId: input.districtId || null,
      cityId: input.cityId || null,
      ...(await resolvePin(input.cityId, input.latitude, input.longitude)),
      openingHours: input.openingHours,
      status,
      rejectionReason: status === "PENDING" ? null : existing.rejectionReason,
      isFeatured: status === "APPROVED" ? existing.isFeatured : false,
    },
    include,
  });
  if (!staff && existing.status === "APPROVED" && status === "PENDING") {
    await prisma.sponsoredContent.updateMany({ where: { targetType: "BUSINESS", targetId: id, isActive: true }, data: { isActive: false } });
  }
  if (status === "PENDING" && existing.status !== "PENDING") {
    await notifyAdmins({ type: "business_review", titleKey: "notify.adminListing.title", bodyKey: "notify.adminListing.body", vars: { name: user.name, title: row.name }, link: "/admin/businesses" });
  }
  return toBusinessDetail(row, user);
}

export async function reviewBusiness(actor: SessionUser, id: string, raw: unknown) {
  const user = requirePermission(actor, "businesses.review");
  const input = parseBody(reviewSchema, raw);
  const existing = await prisma.business.findFirst({ where: { id, deletedAt: null } });
  if (!existing) throw new AppError(404, "Not found", "NOT_FOUND");
  if ((input.action === "reject" || input.action === "request_info") && (input.reason ?? "").trim().length < 3) {
    throw new AppError(422, "A reason is required", "VALIDATION");
  }
  const data: Prisma.BusinessUpdateInput = {};
  if (input.action === "approve") Object.assign(data, { status: "APPROVED", rejectionReason: null });
  if (input.action === "reject") Object.assign(data, { status: "REJECTED", rejectionReason: input.reason, isFeatured: false });
  if (input.action === "request_info") Object.assign(data, { adminNote: input.reason, status: "PENDING" });
  if (input.action === "suspend") Object.assign(data, { status: "SUSPENDED", isFeatured: false });
  if (input.action === "expire") Object.assign(data, { status: "EXPIRED", isFeatured: false });
  if (input.action === "feature") {
    if (existing.status !== "APPROVED") throw new AppError(400, "Only approved businesses can be featured", "VALIDATION");
    data.isFeatured = true;
  }
  if (input.action === "unfeature") data.isFeatured = false;
  const row = await prisma.business.update({ where: { id }, data, include });
  if (["reject", "suspend", "expire"].includes(input.action)) {
    await prisma.sponsoredContent.updateMany({ where: { targetType: "BUSINESS", targetId: id, isActive: true }, data: { isActive: false } });
  }
  await audit(user.id, `business.${input.action}`, "business", id, { reason: input.reason });
  if (input.action === "approve") {
    await notify(existing.ownerId, { type: "business_approved", titleKey: "notify.businessApproved.title", bodyKey: "notify.businessApproved.body", vars: { title: existing.name }, link: `/business/${existing.slug}` });
  }
  if (input.action === "reject") {
    await notify(existing.ownerId, { type: "business_rejected", titleKey: "notify.businessRejected.title", bodyKey: "notify.businessRejected.body", vars: { title: existing.name, reason: input.reason ?? "" }, link: `/dashboard/businesses/${id}/edit` });
  }
  return toBusinessDetail(row, user);
}

export async function getBusiness(slugOrId: string, viewer: SessionUser | null, countView = false) {
  await expireIfDue();
  const row = await prisma.business.findFirst({ where: { deletedAt: null, OR: [{ id: slugOrId }, { slug: slugOrId }] }, include });
  if (!row) return null;
  const staff = viewer?.permissions.includes("businesses.review");
  const owner = viewer?.id === row.ownerId;
  if (row.status !== "APPROVED" && !staff && !owner) return null;
  if (countView && row.status === "APPROVED") {
    await prisma.business.update({ where: { id: row.id }, data: { viewCount: { increment: 1 } } });
    await prisma.analyticsEvent.create({ data: { type: "business_view", targetType: "business", targetId: row.id } });
  }
  const sponsored = await sponsoredMap([row.id]);
  return toBusinessDetail(row, viewer, sponsored.get(row.id) ?? null);
}

export async function deleteBusiness(actor: SessionUser, id: string) {
  const user = requireUser(actor);
  const existing = await prisma.business.findFirst({ where: { id, deletedAt: null } });
  if (!existing) throw new AppError(404, "Not found", "NOT_FOUND");
  ownsOrStaff(user, existing.ownerId, "businesses.review");
  await prisma.business.update({ where: { id }, data: { deletedAt: new Date(), status: "SUSPENDED", isFeatured: false } });
  await prisma.sponsoredContent.updateMany({ where: { targetType: "BUSINESS", targetId: id, isActive: true }, data: { isActive: false } });
  if (user.permissions.includes("businesses.review")) await audit(user.id, "business.delete", "business", id);
  return { ok: true };
}

export async function setBusinessImage(actor: SessionUser, id: string, kind: "logo" | "cover", url: string) {
  const user = requireUser(actor);
  const existing = await prisma.business.findFirst({ where: { id, deletedAt: null } });
  if (!existing) throw new AppError(404, "Not found", "NOT_FOUND");
  ownsOrStaff(user, existing.ownerId, "businesses.review");
  const previous = kind === "logo" ? existing.logoUrl : existing.coverUrl;
  await prisma.business.update({ where: { id }, data: kind === "logo" ? { logoUrl: url } : { coverUrl: url } });
  await removeUpload(previous);
  return { ok: true };
}
