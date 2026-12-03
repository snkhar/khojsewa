import { listProperties } from "@/server/properties";
import { getBusiness, listBusinesses } from "@/server/businesses";
import { getPost, listPosts } from "@/server/posts";
import { getProperty } from "@/server/properties";
import { listedLocationIds, listPropertyCategories } from "@/server/catalog";
import { listSponsorships } from "@/server/sponsored";
import { prisma } from "@/lib/prisma";
import { expireIfDue } from "@/server/expire";
import { livePropertyWhere } from "@/server/listing-term";
import type { AdPlacement } from "@prisma/client";

export async function sponsoredCards(placement: AdPlacement) {
  const rows = await listSponsorships({ placement, active: true });
  const cards: Array<
    | { kind: "property"; priority: number; sponsoredId: string; item: NonNullable<Awaited<ReturnType<typeof getProperty>>> }
    | { kind: "business"; priority: number; sponsoredId: string; item: NonNullable<Awaited<ReturnType<typeof getBusiness>>> }
    | { kind: "post"; priority: number; sponsoredId: string; item: NonNullable<Awaited<ReturnType<typeof getPost>>> }
  > = [];
  for (const row of rows) {
    if (cards.length >= 8) break;
    if (row.targetType === "PROPERTY") {
      const item = await getProperty(row.targetId, null);
      if (item?.status === "APPROVED") cards.push({ kind: "property", priority: row.priority, sponsoredId: row.id, item: { ...item, isSponsored: true, sponsoredId: row.id } });
    } else if (row.targetType === "BUSINESS") {
      const item = await getBusiness(row.targetId, null);
      if (item?.status === "APPROVED") cards.push({ kind: "business", priority: row.priority, sponsoredId: row.id, item: { ...item, isSponsored: true, sponsoredId: row.id } });
    } else {
      const item = await getPost(row.targetId, null);
      if (item?.status === "APPROVED") cards.push({ kind: "post", priority: row.priority, sponsoredId: row.id, item: { ...item, isSponsored: true, sponsoredId: row.id } });
    }
  }
  return cards;
}

export async function getHomeData() {
  await expireIfDue();
  const published = { pageSize: 6, sort: "published" as const };
  const live = await livePropertyWhere();
  const [recent, rent, sale, featured, categories, businesses, offers, openings, relocated, sponsored, grouped, counted, photos] = await Promise.all([
    listProperties(published),
    listProperties({ ...published, listingType: "RENT" }),
    listProperties({ ...published, listingType: "SALE" }),
    listProperties({ ...published, featured: true, sort: "featured" }),
    listPropertyCategories(),
    listBusinesses({ pageSize: 6 }),
    listPosts({ pageSize: 6 }),
    listPosts({ pageSize: 6, type: "NEW_OPENING" }),
    listPosts({ pageSize: 6, type: "RELOCATION" }),
    sponsoredCards("HOMEPAGE_LISTINGS"),
    prisma.property.groupBy({
      by: ["cityId"],
      where: { ...live, cityId: { not: null } },
      _count: { _all: true },
    }),
    prisma.property.groupBy({ by: ["categoryId"], where: live, _count: { _all: true } }),
    prisma.property.findMany({
      where: { ...live, images: { some: { isVideo: false } } },
      orderBy: { approvedAt: "desc" },
      take: 80,
      select: {
        categoryId: true,
        cityId: true,
        images: { where: { isVideo: false }, orderBy: { isCover: "desc" }, take: 1, select: { url: true } },
      },
    }),
  ]);
  const categoryCount = new Map(counted.map((row) => [row.categoryId, row._count._all]));
  const categoryImage = new Map<string, string>();
  const cityImage = new Map<string, string>();
  for (const row of photos) {
    const url = row.images[0]?.url;
    if (!url?.startsWith("/")) continue;
    if (!categoryImage.has(row.categoryId)) categoryImage.set(row.categoryId, url);
    if (row.cityId && !cityImage.has(row.cityId)) cityImage.set(row.cityId, url);
  }
  const selected = await listedLocationIds();
  const ids = grouped.map((row) => row.cityId).filter((id): id is string => Boolean(id)).filter((id) => !selected || selected.includes(id));
  const cities = ids.length ? await prisma.location.findMany({ where: { id: { in: ids } } }) : [];
  const places = grouped
    .map((row) => {
      const city = cities.find((item) => item.id === row.cityId);
      if (!city || !row.cityId) return null;
      return { id: row.cityId, name: city.name, nameNe: city.nameNe, count: row._count._all, image: cityImage.get(row.cityId) || "" };
    })
    .filter((row): row is { id: string; name: string; nameNe: string; count: number; image: string } => Boolean(row))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .slice(0, 12);
  return {
    recent: recent.items,
    rent: rent.items,
    sale: sale.items,
    featured: featured.items,
    latest: recent.items,
    businesses: businesses.items,
    offers: offers.items,
    openings: openings.items,
    relocated: relocated.items,
    sponsoredProperties: sponsored.flatMap((card) => card.kind === "property" ? [card.item] : []),
    sponsoredBusinesses: sponsored.flatMap((card) => card.kind === "business" ? [card.item] : []),
    categories: categories.map((category) => ({
      id: category.id,
      slug: category.slug,
      nameEn: category.nameEn,
      nameNe: category.nameNe,
      defaultType: category.defaultType,
      count: categoryCount.get(category.id) ?? 0,
      image: categoryImage.get(category.id) || "",
    })),
    places,
  };
}
