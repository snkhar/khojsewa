import { prisma } from "@/lib/prisma";
import { notify } from "@/server/notify";
import { processDueJobs } from "@/server/notify-jobs";
import { addDays, listingTerms, remainingDays } from "@/server/listing-term";

let lastRun = 0;

export async function expireStale() {
  const now = new Date();
  const posts = await prisma.businessPost.findMany({
    where: { status: "APPROVED", deletedAt: null, endDate: { lt: now } },
    select: { id: true, title: true, authorId: true },
  });
  if (posts.length) {
    await prisma.businessPost.updateMany({ where: { id: { in: posts.map((post) => post.id) } }, data: { status: "EXPIRED" } });
    for (const post of posts) {
      await notify(post.authorId, {
        type: "post_expired",
        titleKey: "notify.postExpired.title",
        bodyKey: "notify.postExpired.body",
        vars: { title: post.title },
        link: "/dashboard/promotions",
      });
    }
  }

  const terms = await listingTerms();
  const properties = terms.enabled
    ? await prisma.property.findMany({
        where: { status: "APPROVED", deletedAt: null, expiresAt: { lt: now } },
        select: { id: true, title: true, ownerId: true },
      })
    : [];
  if (properties.length) {
    const ids = properties.map((item) => item.id);
    await prisma.property.updateMany({ where: { id: { in: ids } }, data: { status: "EXPIRED", isFeatured: false } });
    await prisma.sponsoredContent.updateMany({ where: { targetType: "PROPERTY", targetId: { in: ids }, isActive: true }, data: { isActive: false } });
    for (const property of properties) {
      await notifyOnce(property.ownerId, "listing_expired", `/dashboard/properties/${property.id}`, {
        type: "listing_expired",
        titleKey: "notify.listingExpired.title",
        bodyKey: "notify.listingExpired.body",
        vars: { title: property.title },
        link: `/dashboard/properties/${property.id}`,
      });
    }
  }
  if (terms.enabled) {
    const horizon = addDays(now, Math.max(...terms.warningDays));
    const upcoming = await prisma.property.findMany({
      where: { status: "APPROVED", deletedAt: null, expiresAt: { gt: now, lte: horizon } },
      select: { id: true, title: true, ownerId: true, expiresAt: true, durationDays: true },
    });
    const marks = [...terms.warningDays].filter((day) => day > 0).sort((a, b) => a - b);
    for (const property of upcoming) {
      if (!property.expiresAt) continue;
      const left = remainingDays(property.expiresAt, now);
      if (left == null || left <= 0) continue;
      if (property.durationDays != null && left >= property.durationDays) continue;
      const mark = marks.find((day) => left <= day);
      if (!mark) continue;
      await notifyOnce(property.ownerId, `listing_warn_${mark}`, `/dashboard/properties/${property.id}`, {
        type: `listing_warn_${mark}`,
        titleKey: "notify.listingWarn.title",
        bodyKey: "notify.listingWarn.body",
        vars: { title: property.title, days: left },
        link: `/dashboard/properties/${property.id}`,
      });
    }
  }

  const ads = await prisma.sponsoredContent.findMany({
    where: { isActive: true, endDate: { lt: now } },
  });
  if (!ads.length) return { posts: posts.length, properties: properties.length, ads: 0 };
  await prisma.sponsoredContent.updateMany({ where: { id: { in: ads.map((ad) => ad.id) } }, data: { isActive: false } });
  for (const ad of ads) {
    const owner = await ownerOfTarget(ad.targetType, ad.targetId);
    if (!owner) continue;
    await notify(owner.id, {
      type: "sponsored_expired",
      titleKey: "notify.sponsoredOff.title",
      bodyKey: "notify.sponsoredOff.body",
      vars: { title: owner.title },
      link: owner.link,
    });
  }
  return { posts: posts.length, properties: properties.length, ads: ads.length };
}

export function holdExpireTimer() {
  lastRun = Date.now();
}

export async function expireIfDue() {
  if (Date.now() - lastRun < 60_000) return;
  lastRun = Date.now();
  try {
    await expireStale();
    await processDueJobs();
  } catch (error) {
    lastRun = 0;
    console.error(error);
  }
}

async function notifyOnce(
  userId: string,
  type: string,
  link: string,
  notice: { type: string; titleKey: string; bodyKey: string; vars?: Record<string, string | number>; link?: string },
) {
  const existing = await prisma.notification.findFirst({ where: { userId, type, link } });
  if (existing) return;
  await notify(userId, notice);
}

async function ownerOfTarget(type: string, id: string) {
  if (type === "PROPERTY") {
    const row = await prisma.property.findUnique({ where: { id }, select: { ownerId: true, title: true, slug: true } });
    return row ? { id: row.ownerId, title: row.title, link: `/property/${row.slug}` } : null;
  }
  if (type === "BUSINESS") {
    const row = await prisma.business.findUnique({ where: { id }, select: { ownerId: true, name: true, slug: true } });
    return row ? { id: row.ownerId, title: row.name, link: `/business/${row.slug}` } : null;
  }
  const row = await prisma.businessPost.findUnique({ where: { id }, select: { authorId: true, title: true, slug: true } });
  return row ? { id: row.authorId, title: row.title, link: `/offers/${row.slug}` } : null;
}
