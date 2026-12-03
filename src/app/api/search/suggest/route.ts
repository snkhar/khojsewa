import { fail, ok } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";
import { clientIp } from "@/lib/sanitize";
import { listedLocationIds } from "@/server/catalog";
import { livePropertyWhere } from "@/server/listing-term";
import { AppError } from "@/lib/errors";

export async function GET(request: Request) {
  try {
    if (!(await rateLimit(`suggest:${clientIp(request)}`, 40, 60 * 1000))) throw new AppError(429, "Too many requests", "RATE_LIMITED");
    const q = new URL(request.url).searchParams.get("q")?.trim().slice(0, 80) || "";
    if (q.length < 2) return ok({ locations: [], categories: [], titles: [] });
    const live = await livePropertyWhere();
    const selected = await listedLocationIds();
    const [locations, categories, titles] = await Promise.all([
      prisma.location.findMany({
        where: {
          OR: [{ name: { contains: q } }, { nameNe: { contains: q } }],
          ...(selected ? { id: { in: selected.length ? selected : ["none"] } } : {}),
        },
        select: { id: true, name: true, nameNe: true, type: true },
        orderBy: { name: "asc" },
        take: 6,
      }),
      prisma.propertyCategory.findMany({
        where: { isActive: true, OR: [{ nameEn: { contains: q } }, { nameNe: { contains: q } }, { slug: { contains: q } }] },
        select: { slug: true, nameEn: true, nameNe: true, defaultType: true },
        orderBy: { sortOrder: "asc" },
        take: 5,
      }),
      prisma.property.findMany({
        where: { ...live, OR: [{ title: { contains: q } }, { titleEn: { contains: q } }, { titleNe: { contains: q } }] },
        select: { title: true, slug: true, listingType: true, city: { select: { name: true, nameNe: true } } },
        orderBy: { approvedAt: "desc" },
        take: 5,
      }),
    ]);
    return ok({
      locations: locations.map((row) => ({ id: row.id, name: row.name, nameNe: row.nameNe, type: row.type })),
      categories: categories.map((row) => ({ slug: row.slug, nameEn: row.nameEn, nameNe: row.nameNe, defaultType: row.defaultType })),
      titles: titles.map((row) => ({ title: row.title, slug: row.slug, listingType: row.listingType, city: row.city })),
    });
  } catch (error) {
    return fail(error);
  }
}
