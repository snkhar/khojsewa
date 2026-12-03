import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { livePropertyWhere } from "@/server/listing-term";
import { absoluteUrl, publishedSeo, siteOrigin } from "@/server/seo";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const config = await publishedSeo();
  const origin = siteOrigin(config);
  const now = new Date();
  const [properties, businesses, posts, categories, cities] = await Promise.all([
    config.indexProperties ? prisma.property.findMany({ where: { AND: [await livePropertyWhere(now), { OR: [{ seo: null }, { seo: { is: { noindex: false } } }] }] }, select: { slug: true, updatedAt: true, images: { where: { isVideo: false }, orderBy: [{ isCover: "desc" }, { sortOrder: "asc" }], take: 1, select: { url: true } } } }) : [],
    config.indexBusinesses ? prisma.business.findMany({ where: { status: "APPROVED", deletedAt: null }, select: { slug: true, updatedAt: true } }) : [],
    config.indexOffers ? prisma.businessPost.findMany({ where: { status: "APPROVED", deletedAt: null, OR: [{ endDate: null }, { endDate: { gt: now } }] }, select: { slug: true, updatedAt: true } }) : [],
    config.indexCategories ? prisma.propertyCategory.findMany({ where: { isActive: true }, select: { slug: true, defaultType: true } }) : [],
    config.indexLocations ? prisma.location.findMany({ where: { type: "city", propertiesCity: { some: await livePropertyWhere(now) } }, select: { id: true }, take: 200 }) : [],
  ]);
  const staticPaths = [
    config.indexHome ? "/" : "",
    config.indexListings ? "/rent" : "",
    config.indexListings ? "/buy" : "",
    config.indexListings ? "/properties" : "",
    config.indexBusinesses ? "/businesses" : "",
    config.indexOffers ? "/offers" : "",
  ].filter(Boolean);
  return [
    ...staticPaths.map((path) => ({ url: `${origin}${path === "/" ? "/" : path}`, changeFrequency: "daily" as const, priority: path === "/" ? 1 : 0.7 })),
    ...categories.map((category) => ({ url: `${origin}${category.defaultType === "SALE" ? "/buy" : "/rent"}?category=${category.slug}` })),
    ...cities.map((city) => ({ url: `${origin}/properties?cityId=${city.id}` })),
    ...properties.map((item) => ({
      url: `${origin}/property/${item.slug}`,
      lastModified: item.updatedAt,
      images: item.images[0]?.url ? [absoluteUrl(origin, item.images[0].url)] : undefined,
    })),
    ...businesses.map((item) => ({ url: `${origin}/business/${item.slug}`, lastModified: item.updatedAt })),
    ...posts.map((item) => ({ url: `${origin}/offers/${item.slug}`, lastModified: item.updatedAt })),
  ];
}
