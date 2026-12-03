import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/server/access";
import type { SessionUser } from "@/lib/types";

export async function dashboardStats(actor: SessionUser) {
  requirePermission(actor, "analytics.view");
  const now = new Date();
  const [
    users,
    properties,
    pendingProperties,
    approvedProperties,
    businesses,
    pendingBusinesses,
    activePromotions,
    sponsored,
    newRequests,
    completedVideos,
  ] = await Promise.all([
    prisma.user.count({ where: { deletedAt: null } }),
    prisma.property.count({ where: { deletedAt: null } }),
    prisma.property.count({ where: { deletedAt: null, status: "PENDING" } }),
    prisma.property.count({ where: { deletedAt: null, status: "APPROVED" } }),
    prisma.business.count({ where: { deletedAt: null } }),
    prisma.business.count({ where: { deletedAt: null, status: "PENDING" } }),
    prisma.businessPost.count({ where: { deletedAt: null, status: "APPROVED", business: { status: "APPROVED" }, OR: [{ endDate: null }, { endDate: { gt: now } }] } }),
    prisma.sponsoredContent.count({ where: { isActive: true, startDate: { lte: now }, endDate: { gt: now } } }),
    prisma.contentServiceRequest.count({ where: { status: "NEW" } }),
    prisma.contentServiceRequest.count({ where: { status: "COMPLETED" } }),
  ]);
  const [activeUsers, suspendedUsers, rejectedProperties, expiredProperties, rentProperties, saleProperties, reports, unresolvedReports] = await Promise.all([
    prisma.user.count({ where: { deletedAt: null, status: "ACTIVE" } }),
    prisma.user.count({ where: { deletedAt: null, status: "SUSPENDED" } }),
    prisma.property.count({ where: { deletedAt: null, status: "REJECTED" } }),
    prisma.property.count({ where: { deletedAt: null, status: "EXPIRED" } }),
    prisma.property.count({ where: { deletedAt: null, listingType: "RENT" } }),
    prisma.property.count({ where: { deletedAt: null, listingType: "SALE" } }),
    prisma.report.count(),
    prisma.report.count({ where: { status: { in: ["OPEN", "REVIEWING"] } } }),
  ]);
  return {
    users, activeUsers, suspendedUsers, properties, pendingProperties, approvedProperties, rejectedProperties, expiredProperties, rentProperties, saleProperties, reports, unresolvedReports,
    businesses, pendingBusinesses, activePromotions, sponsored, newRequests, completedVideos,
  };
}

function rangeStart(range: string) {
  const now = new Date();
  if (range === "7") return new Date(now.getTime() - 7 * 86400000);
  if (range === "30") return new Date(now.getTime() - 30 * 86400000);
  if (range === "90") return new Date(now.getTime() - 90 * 86400000);
  if (range === "year") return new Date(now.getFullYear(), 0, 1);
  return null;
}

async function datedCounts(table: "properties" | "users", since: Date | null) {
  const rows = table === "properties"
    ? since
      ? await prisma.$queryRaw<Array<{ bucket: string; total: bigint }>>`SELECT DATE_FORMAT(created_at, '%Y-%m-%d') AS bucket, COUNT(*) AS total FROM properties WHERE deleted_at IS NULL AND created_at >= ${since} GROUP BY bucket ORDER BY bucket ASC`
      : await prisma.$queryRaw<Array<{ bucket: string; total: bigint }>>`SELECT DATE_FORMAT(created_at, '%Y-%m') AS bucket, COUNT(*) AS total FROM properties WHERE deleted_at IS NULL GROUP BY bucket ORDER BY bucket ASC`
    : since
      ? await prisma.$queryRaw<Array<{ bucket: string; total: bigint }>>`SELECT DATE_FORMAT(created_at, '%Y-%m-%d') AS bucket, COUNT(*) AS total FROM users WHERE deleted_at IS NULL AND created_at >= ${since} GROUP BY bucket ORDER BY bucket ASC`
      : await prisma.$queryRaw<Array<{ bucket: string; total: bigint }>>`SELECT DATE_FORMAT(created_at, '%Y-%m') AS bucket, COUNT(*) AS total FROM users WHERE deleted_at IS NULL GROUP BY bucket ORDER BY bucket ASC`;
  return rows.map((row) => ({ label: String(row.bucket), count: Number(row.total) })).slice(-24);
}

export async function marketplaceCharts(actor: SessionUser, range = "30") {
  requirePermission(actor, "analytics.view");
  const since = rangeStart(range);
  const created = since ? { gte: since } : undefined;
  const where = { deletedAt: null as null, ...(created ? { createdAt: created } : {}) };
  const [statuses, types, categories, cities, propertyGrowth, userGrowth] = await Promise.all([
    prisma.property.groupBy({ by: ["status"], where, _count: { _all: true } }),
    prisma.property.groupBy({ by: ["listingType"], where, _count: { _all: true } }),
    prisma.property.groupBy({ by: ["categoryId"], where, _count: { _all: true }, orderBy: { _count: { categoryId: "desc" } }, take: 8 }),
    prisma.property.groupBy({ by: ["cityId"], where: { ...where, cityId: { not: null } }, _count: { _all: true }, orderBy: { _count: { cityId: "desc" } }, take: 8 }),
    datedCounts("properties", since),
    datedCounts("users", since),
  ]);
  const [categoryRows, cityRows] = await Promise.all([
    prisma.propertyCategory.findMany({ where: { id: { in: categories.map((item) => item.categoryId) } }, select: { id: true, nameEn: true, nameNe: true } }),
    prisma.location.findMany({ where: { id: { in: cities.map((item) => item.cityId).filter((id): id is string => Boolean(id)) } }, select: { id: true, name: true, nameNe: true } }),
  ]);
  return {
    statuses: statuses.map((item) => ({ label: item.status, count: item._count._all })),
    types: types.map((item) => ({ label: item.listingType, count: item._count._all })),
    categories: categories.map((item) => ({ label: categoryRows.find((row) => row.id === item.categoryId)?.nameEn ?? item.categoryId, count: item._count._all })),
    cities: cities.map((item) => ({ label: cityRows.find((row) => row.id === item.cityId)?.name ?? "—", count: item._count._all })),
    propertyGrowth,
    userGrowth,
  };
}

export async function adminBadges() {
  const [properties, businesses, posts, requests, reports] = await Promise.all([
    prisma.property.count({ where: { deletedAt: null, status: "PENDING" } }),
    prisma.business.count({ where: { deletedAt: null, status: "PENDING" } }),
    prisma.businessPost.count({ where: { deletedAt: null, status: "PENDING" } }),
    prisma.contentServiceRequest.count({ where: { status: "NEW" } }),
    prisma.report.count({ where: { status: "OPEN" } }),
  ]);
  return { properties, businesses, posts, requests, reports };
}

export async function recentAdminFeed(actor: SessionUser) {
  requirePermission(actor, "analytics.view");
  const [properties, businesses, requests, activity, users, reports, approved] = await Promise.all([
    prisma.property.findMany({
      where: { deletedAt: null },
      orderBy: { createdAt: "desc" },
      take: 4,
      select: {
        id: true, title: true, slug: true, status: true, createdAt: true, listingType: true, price: true, currency: true, areaName: true,
        city: { select: { name: true, nameNe: true } },
        category: { select: { nameEn: true, nameNe: true } },
        images: { where: { isVideo: false }, orderBy: { isCover: "desc" }, take: 1, select: { url: true } },
      },
    }),
    prisma.business.findMany({ where: { deletedAt: null }, orderBy: { createdAt: "desc" }, take: 5, select: { id: true, name: true, status: true, createdAt: true } }),
    prisma.contentServiceRequest.findMany({ orderBy: { createdAt: "desc" }, take: 5, select: { id: true, businessName: true, status: true, requestCode: true, createdAt: true } }),
    prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 8, select: { id: true, action: true, entityType: true, entityId: true, createdAt: true, actor: { select: { name: true } } } }),
    prisma.user.findMany({ where: { deletedAt: null }, orderBy: { createdAt: "desc" }, take: 5, select: { id: true, name: true, email: true, createdAt: true, avatarUrl: true } }),
    prisma.report.findMany({ orderBy: { createdAt: "desc" }, take: 5, select: { id: true, reason: true, status: true, targetType: true, createdAt: true } }),
    prisma.property.findMany({ where: { deletedAt: null, status: "APPROVED" }, orderBy: { approvedAt: "desc" }, take: 5, select: { id: true, title: true, approvedAt: true } }),
  ]);
  return { properties, businesses, requests, activity, users, reports, approved };
}

export async function weekChange(actor: SessionUser) {
  requirePermission(actor, "analytics.view");
  const now = new Date();
  const start = new Date(now.getTime() - 7 * 86400000);
  const prev = new Date(now.getTime() - 14 * 86400000);
  const span = (from: Date, to?: Date) => ({ gte: from, ...(to ? { lt: to } : {}) });
  const [usersNow, usersPrev, propsNow, propsPrev, reportsNow, reportsPrev] = await Promise.all([
    prisma.user.count({ where: { deletedAt: null, createdAt: span(start) } }),
    prisma.user.count({ where: { deletedAt: null, createdAt: span(prev, start) } }),
    prisma.property.count({ where: { deletedAt: null, createdAt: span(start) } }),
    prisma.property.count({ where: { deletedAt: null, createdAt: span(prev, start) } }),
    prisma.report.count({ where: { createdAt: span(start) } }),
    prisma.report.count({ where: { createdAt: span(prev, start) } }),
  ]);
  const pct = (current: number, previous: number) => previous > 0 ? Math.round(((current - previous) / previous) * 100) : null;
  return { users: pct(usersNow, usersPrev), properties: pct(propsNow, propsPrev), reports: pct(reportsNow, reportsPrev) };
}

export async function insights(actor: SessionUser) {
  requirePermission(actor, "analytics.view");
  const [properties, businesses, categories, searches, ads] = await Promise.all([
    prisma.property.findMany({ where: { deletedAt: null, status: "APPROVED" }, orderBy: { viewCount: "desc" }, take: 5, select: { title: true, viewCount: true, slug: true } }),
    prisma.business.findMany({ where: { deletedAt: null, status: "APPROVED" }, orderBy: { viewCount: "desc" }, take: 5, select: { name: true, viewCount: true, slug: true } }),
    prisma.property.groupBy({ by: ["categoryId"], where: { deletedAt: null, status: "APPROVED" }, _count: { _all: true }, orderBy: { _count: { categoryId: "desc" } }, take: 5 }),
    prisma.analyticsEvent.findMany({ where: { type: "search" }, orderBy: { createdAt: "desc" }, take: 500, select: { meta: true } }),
    prisma.sponsoredContent.findMany({ orderBy: { impressions: "desc" }, take: 8 }),
  ]);
  const categoryRows = await prisma.propertyCategory.findMany({ where: { id: { in: categories.map((item) => item.categoryId) } } });
  const locationCounts = new Map<string, number>();
  for (const event of searches) {
    try {
      const meta = JSON.parse(event.meta || "{}") as { cityId?: string };
      if (meta.cityId) locationCounts.set(meta.cityId, (locationCounts.get(meta.cityId) ?? 0) + 1);
    } catch {
      /* ignore malformed analytics rows */
    }
  }
  const locationIds = [...locationCounts.keys()];
  const locations = await prisma.location.findMany({ where: { id: { in: locationIds } } });
  return {
    properties,
    businesses,
    categories: categories.map((item) => ({
      name: categoryRows.find((category) => category.id === item.categoryId)?.nameEn ?? item.categoryId,
      count: item._count._all,
    })),
    locations: locations
      .map((location) => ({ name: location.name, count: locationCounts.get(location.id) ?? 0 }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5),
    ads: ads.map((ad) => ({ id: ad.id, targetType: ad.targetType, placement: ad.placement, priority: ad.priority, impressions: ad.impressions, clicks: ad.clicks, isActive: ad.isActive })),
  };
}
