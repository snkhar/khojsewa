import { Prisma, type BusinessPostType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import { makeSlug } from "@/lib/sanitize";
import { excerpt } from "@/lib/format";
import { parseBody, postSchema, reviewSchema } from "@/lib/validators";
import type { CardPost, SessionUser } from "@/lib/types";
import { requirePermission, requireUser } from "@/server/access";
import { audit } from "@/server/audit";
import { notify, notifyAdmins } from "@/server/notify";
import { nextOwnerStatus, parseDate } from "@/server/workflow";
import { expireIfDue } from "@/server/expire";
import { removeUpload } from "@/lib/uploads";

const include = {
  business: { include: { category: true, city: true } },
  city: true,
  province: true,
  images: { orderBy: { sortOrder: "asc" as const } },
} satisfies Prisma.BusinessPostInclude;

type Row = Prisma.BusinessPostGetPayload<{ include: typeof include }>;

function place(row?: { id: string; name: string; nameNe: string } | null) {
  return row ? { id: row.id, name: row.name, nameNe: row.nameNe } : null;
}

export function toPostCard(row: Row, sponsoredId: string | null = null): CardPost {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    excerpt: excerpt(row.description),
    type: row.type,
    coverUrl: row.images[0]?.url ?? row.business.coverUrl,
    startDate: row.startDate ? row.startDate.toISOString().slice(0, 10) : null,
    endDate: row.endDate ? row.endDate.toISOString().slice(0, 10) : null,
    isSponsored: Boolean(sponsoredId),
    sponsoredId,
    businessName: row.business.name,
    businessSlug: row.business.slug,
    city: place(row.city ?? row.business.city),
    status: row.status,
    rejectionReason: row.rejectionReason,
    latitude: row.latitude ?? row.business.latitude,
    longitude: row.longitude ?? row.business.longitude,
  };
}

export type PostDetail = CardPost & {
  description: string;
  videoUrl: string | null;
  address: string | null;
  contactPhone: string | null;
  ctaLabel: string | null;
  ctaUrl: string | null;
  images: { id: string; url: string }[];
  authorId: string;
  businessId: string;
  adminNote: string | null;
};

export function toPostDetail(row: Row, viewer: SessionUser | null, sponsoredId: string | null = null): PostDetail {
  const reveal = Boolean(viewer && (viewer.id === row.authorId || viewer.permissions.includes("posts.review")));
  return {
    ...toPostCard(row, sponsoredId),
    description: row.description,
    videoUrl: row.videoUrl,
    address: row.address,
    contactPhone: viewer ? row.contactPhone ?? row.business.phone : null,
    ctaLabel: row.ctaLabel,
    ctaUrl: row.ctaUrl,
    images: row.images.map((image) => ({ id: image.id, url: image.url })),
    authorId: row.authorId,
    businessId: row.businessId,
    adminNote: reveal ? row.adminNote : null,
    rejectionReason: reveal ? row.rejectionReason : null,
  };
}

async function sponsoredMap(ids: string[]) {
  if (!ids.length) return new Map<string, string>();
  const now = new Date();
  const rows = await prisma.sponsoredContent.findMany({
    where: { targetType: "BUSINESS_POST", targetId: { in: ids }, isActive: true, startDate: { lte: now }, endDate: { gt: now } },
    select: { id: true, targetId: true },
  });
  return new Map(rows.map((row) => [row.targetId, row.id]));
}

const publicWhere = (): Prisma.BusinessPostWhereInput => ({
  deletedAt: null,
  status: "APPROVED",
  business: { status: "APPROVED", deletedAt: null },
  OR: [{ endDate: null }, { endDate: { gt: new Date() } }],
});

export async function listPosts(filters: {
  q?: string;
  type?: BusinessPostType | BusinessPostType[];
  cityId?: string;
  page?: number;
  pageSize?: number;
  authorId?: string;
  businessId?: string;
  status?: string;
  publicOnly?: boolean;
}) {
  await expireIfDue();
  const page = Math.max(1, filters.page ?? 1);
  const pageSize = Math.min(48, filters.pageSize ?? 12);
  const where: Prisma.BusinessPostWhereInput = filters.authorId || filters.status || filters.publicOnly === false ? { deletedAt: null } : publicWhere();
  if (filters.status) where.status = filters.status as Prisma.EnumListingStatusFilter["equals"];
  if (filters.authorId) where.authorId = filters.authorId;
  if (filters.businessId) where.businessId = filters.businessId;
  if (filters.type) where.type = Array.isArray(filters.type) ? { in: filters.type } : filters.type;
  if (filters.cityId) where.cityId = filters.cityId;
  if (filters.q) where.AND = [{ OR: [{ title: { contains: filters.q } }, { description: { contains: filters.q } }] }];
  const [total, rows] = await Promise.all([
    prisma.businessPost.count({ where }),
    prisma.businessPost.findMany({ where, include, orderBy: { createdAt: "desc" }, skip: (page - 1) * pageSize, take: pageSize }),
  ]);
  const sponsored = await sponsoredMap(rows.map((row) => row.id));
  return { items: rows.map((row) => toPostCard(row, sponsored.get(row.id) ?? null)), page, pageSize, total, pageCount: Math.max(1, Math.ceil(total / pageSize)) };
}

export async function createPost(actor: SessionUser, raw: unknown) {
  const user = requireUser(actor);
  const input = parseBody(postSchema, raw);
  const business = await prisma.business.findFirst({ where: { id: input.businessId, deletedAt: null } });
  if (!business) throw new AppError(422, "Choose a business profile", "VALIDATION");
  if (business.ownerId !== user.id && !user.permissions.includes("posts.review")) {
    throw new AppError(403, "You cannot post for this business", "FORBIDDEN");
  }
  if (input.endDate && input.startDate && input.endDate < input.startDate) {
    throw new AppError(422, "End date must be after the start date", "VALIDATION");
  }
  const status = input.intent === "draft" ? "DRAFT" : "PENDING";
  const row = await prisma.businessPost.create({
    data: {
      businessId: business.id,
      authorId: user.id,
      type: input.type,
      title: input.title,
      slug: makeSlug(input.title),
      description: input.description,
      provinceId: input.provinceId || business.provinceId,
      districtId: input.districtId || business.districtId,
      cityId: input.cityId || business.cityId,
      address: input.address || business.address,
      latitude: input.latitude ?? business.latitude,
      longitude: input.longitude ?? business.longitude,
      startDate: parseDate(input.startDate),
      endDate: parseDate(input.endDate),
      contactPhone: input.contactPhone || business.phone,
      ctaLabel: input.ctaLabel,
      ctaUrl: input.ctaUrl,
      status,
    },
    include,
  });
  if (status === "PENDING") {
    await notify(user.id, { type: "post_submitted", titleKey: "notify.listingSubmitted.title", bodyKey: "notify.listingSubmitted.body", vars: { title: row.title }, link: "/dashboard/promotions" });
    await notifyAdmins({ type: "post_review", titleKey: "notify.adminPost.title", bodyKey: "notify.adminPost.body", vars: { name: user.name, title: row.title }, link: "/admin/promotions" });
  }
  return toPostDetail(row, user);
}

export async function updatePost(actor: SessionUser, id: string, raw: unknown) {
  const user = requireUser(actor);
  const input = parseBody(postSchema, raw);
  const existing = await prisma.businessPost.findFirst({ where: { id, deletedAt: null }, include: { business: true } });
  if (!existing) throw new AppError(404, "Not found", "NOT_FOUND");
  const staff = user.permissions.includes("posts.review");
  if (existing.authorId !== user.id && !staff) throw new AppError(403, "You cannot modify this record", "FORBIDDEN");
  const status = nextOwnerStatus(existing.status, input.intent, staff);
  const row = await prisma.businessPost.update({
    where: { id },
    data: {
      type: input.type,
      title: input.title,
      description: input.description,
      provinceId: input.provinceId || null,
      districtId: input.districtId || null,
      cityId: input.cityId || null,
      address: input.address,
      latitude: input.latitude ?? null,
      longitude: input.longitude ?? null,
      startDate: parseDate(input.startDate),
      endDate: parseDate(input.endDate),
      contactPhone: input.contactPhone,
      ctaLabel: input.ctaLabel,
      ctaUrl: input.ctaUrl,
      status,
      rejectionReason: status === "PENDING" ? null : existing.rejectionReason,
    },
    include,
  });
  if (!staff && existing.status === "APPROVED" && status === "PENDING") {
    await prisma.sponsoredContent.updateMany({ where: { targetType: "BUSINESS_POST", targetId: id, isActive: true }, data: { isActive: false } });
  }
  if (status === "PENDING" && existing.status !== "PENDING") {
    await notifyAdmins({ type: "post_review", titleKey: "notify.adminPost.title", bodyKey: "notify.adminPost.body", vars: { name: user.name, title: row.title }, link: "/admin/promotions" });
  }
  return toPostDetail(row, user);
}

export async function reviewPost(actor: SessionUser, id: string, raw: unknown) {
  const user = requirePermission(actor, "posts.review");
  const input = parseBody(reviewSchema, raw);
  const existing = await prisma.businessPost.findFirst({ where: { id, deletedAt: null } });
  if (!existing) throw new AppError(404, "Not found", "NOT_FOUND");
  if ((input.action === "reject" || input.action === "request_info") && (input.reason ?? "").trim().length < 3) {
    throw new AppError(422, "A reason is required", "VALIDATION");
  }
  if (input.action === "approve") {
    const business = await prisma.business.findUnique({ where: { id: existing.businessId } });
    if (!business || business.status !== "APPROVED") throw new AppError(400, "Approve the business profile before its promotion", "VALIDATION");
  }
  const data: Prisma.BusinessPostUpdateInput = {};
  if (input.action === "approve") Object.assign(data, { status: "APPROVED", rejectionReason: null });
  if (input.action === "reject") Object.assign(data, { status: "REJECTED", rejectionReason: input.reason });
  if (input.action === "request_info") Object.assign(data, { adminNote: input.reason, status: "PENDING" });
  if (input.action === "suspend") data.status = "SUSPENDED";
  if (input.action === "expire") data.status = "EXPIRED";
  if (input.action === "feature" || input.action === "unfeature") {
    throw new AppError(400, "Feature the business profile, or sponsor this promotion", "VALIDATION");
  }
  const row = await prisma.businessPost.update({ where: { id }, data, include });
  if (["reject", "suspend", "expire"].includes(input.action)) {
    await prisma.sponsoredContent.updateMany({ where: { targetType: "BUSINESS_POST", targetId: id, isActive: true }, data: { isActive: false } });
  }
  await audit(user.id, `post.${input.action}`, "business_post", id, { reason: input.reason });
  if (input.action === "approve") {
    await notify(existing.authorId, { type: "post_approved", titleKey: "notify.postApproved.title", bodyKey: "notify.postApproved.body", vars: { title: existing.title }, link: `/offers/${existing.slug}` });
  }
  if (input.action === "reject") {
    await notify(existing.authorId, { type: "post_rejected", titleKey: "notify.postRejected.title", bodyKey: "notify.postRejected.body", vars: { title: existing.title, reason: input.reason ?? "" }, link: "/dashboard/promotions" });
  }
  return toPostDetail(row, user);
}

export async function getPost(slugOrId: string, viewer: SessionUser | null, countView = false) {
  await expireIfDue();
  const row = await prisma.businessPost.findFirst({ where: { deletedAt: null, OR: [{ id: slugOrId }, { slug: slugOrId }] }, include });
  if (!row) return null;
  const staff = viewer?.permissions.includes("posts.review");
  const owner = viewer?.id === row.authorId;
  const visible = row.status === "APPROVED" && row.business.status === "APPROVED" && (!row.endDate || row.endDate > new Date());
  if (!visible && !staff && !owner) return null;
  if (countView && visible) {
    await prisma.businessPost.update({ where: { id: row.id }, data: { viewCount: { increment: 1 } } });
  }
  const sponsored = await sponsoredMap([row.id]);
  return toPostDetail(row, viewer, sponsored.get(row.id) ?? null);
}

export async function addPostMedia(actor: SessionUser, id: string, urls: string[]) {
  const user = requireUser(actor);
  const post = await prisma.businessPost.findFirst({ where: { id, deletedAt: null }, include: { images: true } });
  if (!post) throw new AppError(404, "Not found", "NOT_FOUND");
  if (post.authorId !== user.id && !user.permissions.includes("posts.review")) throw new AppError(403, "You cannot modify this record", "FORBIDDEN");
  if (post.images.length + urls.length > 8) throw new AppError(422, "A promotion can have up to 8 photos", "VALIDATION");
  const created = [];
  for (const [index, url] of urls.entries()) {
    created.push(await prisma.businessPostImage.create({ data: { postId: id, url, sortOrder: post.images.length + index } }));
  }
  return created;
}

export async function removePostMedia(actor: SessionUser, id: string, imageId: string) {
  const user = requireUser(actor);
  const image = await prisma.businessPostImage.findFirst({ where: { id: imageId, postId: id }, include: { post: true } });
  if (!image || image.post.deletedAt) throw new AppError(404, "Not found", "NOT_FOUND");
  if (image.post.authorId !== user.id && !user.permissions.includes("posts.review")) throw new AppError(403, "You cannot modify this record", "FORBIDDEN");
  await prisma.businessPostImage.delete({ where: { id: imageId } });
  await removeUpload(image.url);
  return { ok: true };
}

export async function deletePost(actor: SessionUser, id: string) {
  const user = requireUser(actor);
  const post = await prisma.businessPost.findFirst({ where: { id, deletedAt: null } });
  if (!post) throw new AppError(404, "Not found", "NOT_FOUND");
  if (post.authorId !== user.id && !user.permissions.includes("posts.review")) throw new AppError(403, "You cannot modify this record", "FORBIDDEN");
  await prisma.businessPost.update({ where: { id }, data: { deletedAt: new Date(), status: "SUSPENDED" } });
  await prisma.sponsoredContent.updateMany({ where: { targetType: "BUSINESS_POST", targetId: id, isActive: true }, data: { isActive: false } });
  return { ok: true };
}
