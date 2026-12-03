import { prisma } from "@/lib/prisma";
import { livePropertyWhere } from "@/server/listing-term";
import { AppError } from "@/lib/errors";
import { makeSlug, sanitizeText } from "@/lib/sanitize";
import type { SessionUser } from "@/lib/types";
import { requirePermission } from "@/server/access";
import { audit } from "@/server/audit";

export async function listPropertyCategories(listingType?: "RENT" | "SALE") {
  const rows = await prisma.propertyCategory.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } });
  if (!listingType) return rows;
  return rows.filter((row) => row.defaultType == null || row.defaultType === listingType);
}

export async function listBusinessCategories() {
  return prisma.businessCategory.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } });
}

export async function listLocations(parentId?: string | null) {
  return prisma.location.findMany({
    where: { parentId: parentId ? parentId : null },
    orderBy: { name: "asc" },
  });
}

export async function searchLocations() {
  return prisma.location.findMany({
    select: { id: true, parentId: true, name: true, nameNe: true, type: true },
    orderBy: { name: "asc" },
  });
}

export async function listingAreas() {
  const rows = await prisma.property.findMany({
    where: { ...(await livePropertyWhere()), areaName: { not: null }, cityId: { not: null } },
    select: { cityId: true, areaName: true },
    take: 300,
  });
  const seen = new Set<string>();
  const areas: { cityId: string; name: string }[] = [];
  for (const row of rows) {
    const name = row.areaName?.trim();
    if (!name || !row.cityId) continue;
    const key = `${row.cityId}:${name.toLocaleLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    areas.push({ cityId: row.cityId, name });
  }
  return areas.sort((a, b) => a.name.localeCompare(b.name));
}

export async function busiestCities(limit = 6) {
  const rows = await prisma.property.groupBy({
    by: ["cityId"],
    where: { ...(await livePropertyWhere()), cityId: { not: null } },
    _count: { _all: true },
  });
  return rows
    .filter((row) => row.cityId)
    .sort((a, b) => b._count._all - a._count._all)
    .slice(0, limit)
    .map((row) => ({ cityId: row.cityId as string, count: row._count._all }));
}

export async function cityChoices() {
  const cities = await prisma.location.findMany({
    where: { type: "city" },
    include: { parent: { include: { parent: true } } },
    orderBy: { name: "asc" },
  });
  return cities.map((city) => ({
    id: city.id,
    name: city.name,
    nameNe: city.nameNe,
    provinceId: city.parent?.parentId ?? "",
    districtId: city.parentId ?? "",
    latitude: city.latitude,
    longitude: city.longitude,
  }));
}

export async function saveCategory(actor: SessionUser, kind: "property" | "business", input: { id?: string; nameEn: string; nameNe: string; defaultType?: "RENT" | "SALE" | null }) {
  requirePermission(actor, "categories.manage");
  const nameEn = sanitizeText(input.nameEn);
  const nameNe = sanitizeText(input.nameNe);
  if (nameEn.length < 2 || nameNe.length < 2) throw new AppError(422, "Name is required", "VALIDATION");
  if (kind === "property") {
    if (input.id) {
      const row = await prisma.propertyCategory.update({ where: { id: input.id }, data: { nameEn, nameNe, defaultType: input.defaultType ?? null } });
      await audit(actor.id, "category.update", "property_category", row.id);
      return row;
    }
    const row = await prisma.propertyCategory.create({ data: { slug: makeSlug(nameEn), nameEn, nameNe, defaultType: input.defaultType ?? null } });
    await audit(actor.id, "category.create", "property_category", row.id);
    return row;
  }
  if (input.id) {
    const row = await prisma.businessCategory.update({ where: { id: input.id }, data: { nameEn, nameNe } });
    await audit(actor.id, "category.update", "business_category", row.id);
    return row;
  }
  const row = await prisma.businessCategory.create({ data: { slug: makeSlug(nameEn), nameEn, nameNe } });
  await audit(actor.id, "category.create", "business_category", row.id);
  return row;
}

export async function setCategoryActive(actor: SessionUser, kind: "property" | "business", id: string, isActive: boolean) {
  requirePermission(actor, "categories.manage");
  if (kind === "property") return prisma.propertyCategory.update({ where: { id }, data: { isActive } });
  return prisma.businessCategory.update({ where: { id }, data: { isActive } });
}

export async function saveLocation(actor: SessionUser, input: { name: string; nameNe: string; type: string; parentId?: string | null; latitude?: number | null; longitude?: number | null }) {
  requirePermission(actor, "locations.manage");
  const name = sanitizeText(input.name);
  const nameNe = sanitizeText(input.nameNe);
  if (!["province", "district", "city"].includes(input.type) || name.length < 2 || nameNe.length < 2) {
    throw new AppError(422, "Location details are incomplete", "VALIDATION");
  }
  if (input.type !== "province" && !input.parentId) throw new AppError(422, "Choose a parent location", "VALIDATION");
  const row = await prisma.location.create({
    data: {
      name,
      nameNe,
      type: input.type,
      slug: makeSlug(name),
      parentId: input.parentId || null,
      latitude: input.latitude ?? null,
      longitude: input.longitude ?? null,
    },
  });
  await audit(actor.id, "location.create", "location", row.id);
  return row;
}

export async function deleteLocation(actor: SessionUser, id: string) {
  requirePermission(actor, "locations.manage");
  const [children, properties, businesses] = await Promise.all([
    prisma.location.count({ where: { parentId: id } }),
    prisma.property.count({ where: { deletedAt: null, OR: [{ provinceId: id }, { districtId: id }, { cityId: id }] } }),
    prisma.business.count({ where: { deletedAt: null, OR: [{ provinceId: id }, { districtId: id }, { cityId: id }] } }),
  ]);
  if (children || properties || businesses) throw new AppError(409, "This location is still in use", "CONFLICT");
  await prisma.location.delete({ where: { id } });
  await audit(actor.id, "location.delete", "location", id);
  return { ok: true };
}
