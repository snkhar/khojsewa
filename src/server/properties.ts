import { Prisma, type ListingStatus, type ListingType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import { makeSlug } from "@/lib/sanitize";
import { asNumber, excerpt } from "@/lib/format";
import { parseBody, propertySchema, reviewSchema, renewListingSchema } from "@/lib/validators";
import type { CardProperty, SessionUser } from "@/lib/types";
import { ownsOrStaff, requirePermission, requireUser } from "@/server/access";
import { audit } from "@/server/audit";
import { notify, notifyAdmins } from "@/server/notify";
import { getAllSettings } from "@/server/settings";
import { nextOwnerStatus, parseDate } from "@/server/workflow";
import { fitPropertyDetails } from "@/lib/property-fields";
import { expireIfDue } from "@/server/expire";
import { addDays, assertDuration, listingTerms, livePropertyWhere, pastDue, endOfPlatformDay } from "@/server/listing-term";
import { listedLocationIds, visibleLocationIds } from "@/server/catalog";
import { chargeDuration, consumeUnlock, isPaidDuration } from "@/server/listing-unlock";
import { localizedCopy } from "@/server/listing-copy";
import { storeListingCopy } from "@/server/translate-listing";
import { getLocale } from "@/server/current-user";
import { removeUpload } from "@/lib/uploads";

const include = {
  category: true,
  province: true,
  district: true,
  city: true,
  images: { orderBy: { sortOrder: "asc" as const } },
  owner: { select: { name: true, avatarUrl: true, createdAt: true } },
} satisfies Prisma.PropertyInclude;

const contactOmit = {
  ownerName: true,
  contactPhone: true,
  whatsapp: true,
  contactPreference: true,
  address: true,
  adminNote: true,
} satisfies Prisma.PropertyOmit;

const hiddenContact = { ...contactOmit, rejectionReason: true } satisfies Prisma.PropertyOmit;

type Row = Prisma.PropertyGetPayload<{ include: typeof include }>;

export type PropertyDetail = CardProperty & {
  description: string;
  bathrooms: number | null;
  kitchens: number | null;
  floorNumber: number | null;
  totalFloors: number | null;
  size: string | null;
  availableFrom: string | null;
  address: string | null;
  district: CardProperty["city"];
  images: { id: string; url: string; isCover: boolean; isVideo: boolean }[];
  ownerName: string | null;
  contactPhone: string | null;
  whatsapp: string | null;
  contactPreference: string | null;
  ownerId: string;
  canContact: boolean;
  adminNote: string | null;
  rejectionReason: string | null;
  viewCount: number;
  originalTitle: string;
  originalDescription: string;
  titleEn: string | null;
  titleNe: string | null;
  descriptionEn: string | null;
  descriptionNe: string | null;
  contentLocale: string | null;
  translationStatus: string | null;
  translationError: string | null;
  categoryId: string;
  provinceId: string | null;
  districtId: string | null;
  cityId: string | null;
  live: boolean;
  ownerPublic: { name: string; avatarUrl: string | null; memberSince: string };
};

function place(row?: { id: string; name: string; nameNe: string } | null) {
  return row ? { id: row.id, name: row.name, nameNe: row.nameNe } : null;
}

async function viewerLocale() {
  try {
    const locale = await getLocale();
    return locale === "en" ? "en" : "ne";
  } catch {
    return "ne" as const;
  }
}

export function toPropertyCard(row: Row, sponsoredId: string | null = null, locale = "ne"): CardProperty {
  const cover = row.images.find((image) => image.isCover && !image.isVideo) ?? row.images.find((image) => !image.isVideo);
  return {
    id: row.id,
    slug: row.slug,
    title: localizedCopy(locale, row.title, row.titleEn, row.titleNe),
    listingType: row.listingType,
    price: asNumber(row.price),
    currency: row.currency,
    negotiable: row.negotiable,
    bedrooms: row.bedrooms,
    bathrooms: row.bathrooms,
    bathroomType: row.bathroomType === "ATTACHED" || row.bathroomType === "COMMON" ? row.bathroomType : null,
    parking: row.parking,
    furnished: row.furnished,
    size: row.size,
    isFeatured: row.isFeatured,
    isSponsored: Boolean(sponsoredId),
    sponsoredId,
    coverUrl: cover?.url ?? null,
    areaName: localizedCopy(locale, row.areaName, row.areaNameEn, row.areaNameNe) || null,
    exactLocation: row.exactLocation,
    latitude: row.latitude,
    longitude: row.longitude,
    category: { nameEn: row.category.nameEn, nameNe: row.category.nameNe, slug: row.category.slug },
    city: place(row.city),
    province: place(row.province),
    status: row.status,
    rejectionReason: row.rejectionReason,
    createdAt: row.createdAt.toISOString(),
    durationDays: row.durationDays,
    expiresAt: row.expiresAt ? row.expiresAt.toISOString() : null,
    approvedAt: row.approvedAt ? row.approvedAt.toISOString() : null,
  };
}

export function toPropertyDetail(row: Row, viewer: SessionUser | null, sponsoredId: string | null = null, expirationEnabled = true, locale = "ne"): PropertyDetail {
  const reveal = Boolean(viewer && (viewer.id === row.ownerId || viewer.permissions.includes("properties.review")));
  const live = row.status === "APPROVED" && !pastDue(row.expiresAt, expirationEnabled);
  return {
    ...toPropertyCard(row, sponsoredId, locale),
    description: localizedCopy(locale, row.description, row.descriptionEn, row.descriptionNe),
    originalTitle: row.title,
    originalDescription: row.description,
    titleEn: reveal ? row.titleEn : null,
    titleNe: reveal ? row.titleNe : null,
    descriptionEn: reveal ? row.descriptionEn : null,
    descriptionNe: reveal ? row.descriptionNe : null,
    contentLocale: reveal ? row.contentLocale : null,
    translationStatus: reveal ? row.translationStatus : null,
    translationError: reveal ? row.translationError : null,
    bathrooms: row.bathrooms,
    kitchens: row.kitchens,
    floorNumber: row.floorNumber,
    totalFloors: row.totalFloors,
    size: row.size,
    availableFrom: row.availableFrom ? row.availableFrom.toISOString().slice(0, 10) : null,
    address: reveal ? row.address : localizedCopy(locale, row.areaName, row.areaNameEn, row.areaNameNe),
    district: place(row.district),
    images: row.images.map((image) => ({ id: image.id, url: image.url, isCover: image.isCover, isVideo: image.isVideo })),
    ownerName: reveal ? row.ownerName : null,
    contactPhone: reveal ? row.contactPhone : null,
    whatsapp: reveal ? row.whatsapp : null,
    contactPreference: reveal ? row.contactPreference : null,
    ownerId: row.ownerId,
    canContact: Boolean(viewer) && viewer?.id !== row.ownerId && live,
    adminNote: reveal ? row.adminNote : null,
    rejectionReason: reveal ? row.rejectionReason : null,
    viewCount: row.viewCount,
    live,
    ownerPublic: {
      name: row.owner.name,
      avatarUrl: row.owner.avatarUrl,
      memberSince: row.owner.createdAt.toISOString(),
    },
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
    where: { targetType: "PROPERTY", targetId: { in: ids }, isActive: true, startDate: { lte: now }, endDate: { gt: now } },
    select: { id: true, targetId: true },
  });
  return new Map(rows.map((row) => [row.targetId, row.id]));
}

export type PropertyFilters = {
  q?: string;
  listingType?: ListingType;
  category?: string;
  provinceId?: string;
  districtId?: string;
  cityId?: string;
  minPrice?: number;
  maxPrice?: number;
  bedrooms?: number;
  bathrooms?: number;
  furnished?: string;
  parking?: boolean;
  featured?: boolean;
  withImages?: boolean;
  fresh?: boolean;
  area?: string;
  sort?: string;
  page?: number;
  pageSize?: number;
  ownerId?: string;
  status?: ListingStatus;
  publicOnly?: boolean;
  lat?: number;
  lng?: number;
  recordSearch?: boolean;
};

export async function listProperties(filters: PropertyFilters) {
  await expireIfDue();
  const page = Math.max(1, filters.page ?? 1);
  const pageSize = Math.min(48, Math.max(1, filters.pageSize ?? 12));
  const where: Prisma.PropertyWhereInput = { deletedAt: null };
  const staffBrowse = Boolean(filters.ownerId || filters.status || filters.publicOnly === false);
  if (!staffBrowse) Object.assign(where, await livePropertyWhere());
  if (filters.status) where.status = filters.status;
  if (filters.ownerId) where.ownerId = filters.ownerId;
  if (filters.listingType) where.listingType = filters.listingType;
  if (filters.category) where.category = { slug: filters.category };
  const selected = await listedLocationIds();
  const visible = await visibleLocationIds();
  const allowed = (id?: string) => Boolean(id) && (!visible || visible.has(id as string));
  if (filters.provinceId) where.provinceId = allowed(filters.provinceId) ? filters.provinceId : "none";
  if (filters.districtId) where.districtId = allowed(filters.districtId) ? filters.districtId : "none";
  if (filters.cityId) where.cityId = allowed(filters.cityId) ? filters.cityId : "none";
  if (selected && (filters.provinceId || filters.districtId) && !filters.cityId) {
    where.AND = [...(Array.isArray(where.AND) ? where.AND : where.AND ? [where.AND] : []), {
      OR: [
        { cityId: { in: selected.length ? selected : ["none"] } },
        { districtId: { in: selected.length ? selected : ["none"] } },
        { provinceId: { in: selected.length ? selected : ["none"] } },
      ],
    }];
  }
  if (filters.featured) where.isFeatured = true;
  if (filters.parking) where.parking = true;
  if (filters.bedrooms != null) where.bedrooms = { gte: filters.bedrooms };
  if (filters.bathrooms != null) where.bathrooms = { gte: filters.bathrooms };
  if (filters.area) where.areaName = { contains: filters.area };
  if (filters.withImages) where.images = { some: { isVideo: false } };
  if (filters.fresh) where.approvedAt = { gte: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000) };
  if (filters.furnished === "FURNISHED" || filters.furnished === "SEMI_FURNISHED" || filters.furnished === "UNFURNISHED" || filters.furnished === "NOT_APPLICABLE") {
    where.furnished = filters.furnished;
  }
  let minPrice = filters.minPrice;
  let maxPrice = filters.maxPrice;
  if (minPrice != null && maxPrice != null && minPrice > maxPrice) [minPrice, maxPrice] = [maxPrice, minPrice];
  if (minPrice != null || maxPrice != null) {
    where.price = {};
    if (minPrice != null) where.price.gte = minPrice;
    if (maxPrice != null) where.price.lte = maxPrice;
  }
  if (filters.q) {
    const q = filters.q;
    const text: Prisma.PropertyWhereInput = {
      OR: [
        { title: { contains: q } },
        { titleEn: { contains: q } },
        { titleNe: { contains: q } },
        { description: { contains: q } },
        { descriptionEn: { contains: q } },
        { descriptionNe: { contains: q } },
        { areaName: { contains: q } },
        { areaNameEn: { contains: q } },
        { areaNameNe: { contains: q } },
        { city: placeMatch(q, selected) },
        { district: placeMatch(q, selected) },
        { province: placeMatch(q, selected) },
        { category: { nameEn: { contains: q } } },
        { category: { nameNe: { contains: q } } },
        ...(filters.publicOnly === false ? [
          { address: { contains: q } },
          { id: { contains: q } },
          { owner: { name: { contains: q } } },
          { owner: { email: { contains: q } } },
        ] : []),
      ],
    };
    where.AND = [...(Array.isArray(where.AND) ? where.AND : where.AND ? [where.AND] : []), text];
  }
  if (filters.lat != null && filters.lng != null) {
    where.latitude = { gte: filters.lat - 0.15, lte: filters.lat + 0.15 };
    where.longitude = { gte: filters.lng - 0.15, lte: filters.lng + 0.15 };
  }
  const tie = { id: "asc" as const };
  const priceSort = filters.listingType && (filters.sort === "price_asc" || filters.sort === "price_desc");
  const orderBy: Prisma.PropertyOrderByWithRelationInput[] =
    priceSort && filters.sort === "price_asc"
      ? [{ price: "asc" }, tie]
      : priceSort && filters.sort === "price_desc"
        ? [{ price: "desc" }, tie]
        : filters.sort === "oldest"
          ? [{ createdAt: "asc" }, tie]
          : filters.sort === "updated"
            ? [{ updatedAt: "desc" }, tie]
            : filters.sort === "featured"
              ? [{ isFeatured: "desc" }, { createdAt: "desc" }, tie]
              : filters.sort === "published"
                ? [{ approvedAt: "desc" }, { createdAt: "desc" }, tie]
                : [{ createdAt: "desc" }, tie];

  const locale = await viewerLocale();
  const [total, rows] = await Promise.all([
    prisma.property.count({ where }),
    prisma.property.findMany({ where, include, omit: staffBrowse ? contactOmit : hiddenContact, orderBy, skip: (page - 1) * pageSize, take: pageSize }),
  ]);
  const sponsored = await sponsoredMap(rows.map((row) => row.id));
  if (filters.recordSearch && (filters.q || filters.cityId || filters.lat != null)) {
    await prisma.analyticsEvent.create({
      data: {
        type: "search",
        targetType: "property",
        meta: JSON.stringify({ q: filters.q ?? "", cityId: filters.cityId ?? "", category: filters.category ?? "", listingType: filters.listingType ?? "" }),
      },
    });
  }
  return {
    items: rows.map((row) => toPropertyCard(row as Row, sponsored.get(row.id) ?? null, locale)),
    page,
    pageSize,
    total,
    pageCount: Math.max(1, Math.ceil(total / pageSize)),
  };
}

function placeMatch(q: string, ids: string[] | null): Prisma.LocationWhereInput {
  const name: Prisma.LocationWhereInput = { OR: [{ name: { contains: q } }, { nameNe: { contains: q } }] };
  if (!ids) return name;
  return { AND: [name, { id: { in: ids.length ? ids : ["none"] } }] };
}

async function resolvePin(cityId?: string | null, latitude?: number | null, longitude?: number | null) {
  if (latitude != null && longitude != null) return { latitude, longitude, exactLocation: true };
  if (cityId) {
    const city = await prisma.location.findUnique({ where: { id: cityId } });
    if (city?.latitude != null && city.longitude != null) {
      return { latitude: city.latitude, longitude: city.longitude, exactLocation: false };
    }
  }
  return { latitude: null, longitude: null, exactLocation: false };
}

async function uniqueSlug(title: string) {
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const slug = makeSlug(title);
    const exists = await prisma.property.findUnique({ where: { slug }, select: { id: true } });
    if (!exists) return slug;
  }
  return makeSlug(title);
}

export async function createProperty(actor: SessionUser, raw: unknown) {
  const user = requireUser(actor);
  const input = parseBody(propertySchema, raw);
  const category = await prisma.propertyCategory.findFirst({ where: { id: input.categoryId, isActive: true } });
  if (!category) throw new AppError(422, "Choose a valid category", "VALIDATION");
  if (category.defaultType && category.defaultType !== input.listingType) throw new AppError(422, "This category does not match the listing type", "VALIDATION");
  const details = fitPropertyDetails(category.slug, {
    bedrooms: input.bedrooms ?? null,
    bathrooms: input.bathrooms ?? null,
    kitchens: input.kitchens ?? null,
    floorNumber: input.floorNumber ?? null,
    totalFloors: input.totalFloors ?? null,
    parking: Boolean(input.parking),
    furnished: input.furnished ?? "NOT_APPLICABLE",
    size: input.size ?? null,
    availableFrom: parseDate(input.availableFrom),
  });
  const settings = await getAllSettings();
  const terms = await listingTerms();
  const durationDays = input.durationDays ?? terms.defaultDays;
  assertDuration(durationDays, terms);
  const pin = await resolvePin(input.cityId, input.latitude, input.longitude);
  const status = input.intent === "draft" ? "DRAFT" : "PENDING";
  const row = await prisma.property.create({
    data: {
      ownerId: user.id,
      categoryId: category.id,
      title: input.title,
      slug: await uniqueSlug(input.title),
      description: input.description,
      listingType: input.listingType,
      price: input.price,
      currency: settings.currency || "NPR",
      negotiable: input.negotiable,
      provinceId: input.provinceId || null,
      districtId: input.districtId || null,
      cityId: input.cityId || null,
      areaName: input.areaName,
      address: input.address,
      ...pin,
      ...details,
      bathroomType: category.slug === "room-rent" && (input.bathroomType === "ATTACHED" || input.bathroomType === "COMMON") ? input.bathroomType : null,
      ownerName: input.ownerName,
      contactPhone: input.contactPhone,
      whatsapp: input.whatsapp,
      contactPreference: input.contactPreference,
      status,
      durationDays,
      expiresAt: null,
      submittedAt: status === "PENDING" ? new Date() : null,
    },
    include,
  });
  try {
    await chargeDuration(user.id, durationDays, row.id, null, input.intent, user.permissions.includes("properties.review"));
  } catch (error) {
    await prisma.property.delete({ where: { id: row.id } }).catch(() => undefined);
    throw error;
  }
  if (status === "PENDING") {
    await notify(user.id, { type: "listing_submitted", titleKey: "notify.listingSubmitted.title", bodyKey: "notify.listingSubmitted.body", vars: { title: row.title }, link: "/dashboard/properties" });
    await notifyAdmins({ type: "listing_review", titleKey: "notify.adminListing.title", bodyKey: "notify.adminListing.body", vars: { name: user.name, title: row.title }, link: `/admin/properties/${row.id}` });
  }
  const locale = await viewerLocale();
  await storeListingCopy(row.id, { title: row.title, description: row.description, areaName: row.areaName }, locale).catch(() => undefined);
  const fresh = await prisma.property.findUniqueOrThrow({ where: { id: row.id }, include });
  return toPropertyDetail(fresh, user, null, true, locale);
}

export async function updateProperty(actor: SessionUser, id: string, raw: unknown) {
  const user = requireUser(actor);
  const input = parseBody(propertySchema, raw);
  const existing = await prisma.property.findFirst({ where: { id, deletedAt: null } });
  if (!existing) throw new AppError(404, "Not found", "NOT_FOUND");
  const staff = user.permissions.includes("properties.review");
  ownsOrStaff(user, existing.ownerId, "properties.review");
  const category = await prisma.propertyCategory.findFirst({ where: { id: input.categoryId, isActive: true } });
  if (!category) throw new AppError(422, "Choose a valid category", "VALIDATION");
  if (category.defaultType && category.defaultType !== input.listingType) throw new AppError(422, "This category does not match the listing type", "VALIDATION");
  const details = fitPropertyDetails(category.slug, {
    bedrooms: input.bedrooms ?? null,
    bathrooms: input.bathrooms ?? null,
    kitchens: input.kitchens ?? null,
    floorNumber: input.floorNumber ?? null,
    totalFloors: input.totalFloors ?? null,
    parking: Boolean(input.parking),
    furnished: input.furnished ?? "NOT_APPLICABLE",
    size: input.size ?? null,
    availableFrom: parseDate(input.availableFrom),
  });
  const status = nextOwnerStatus(existing.status, input.intent, staff);
  const terms = await listingTerms();
  const durationDays = input.durationDays ?? existing.durationDays ?? terms.defaultDays;
  assertDuration(durationDays, terms);
  const pin = await resolvePin(input.cityId, input.latitude, input.longitude);
  const row = await prisma.property.update({
    where: { id },
    data: {
      categoryId: category.id,
      title: input.title,
      description: input.description,
      listingType: input.listingType,
      price: input.price,
      negotiable: input.negotiable,
      provinceId: input.provinceId || null,
      districtId: input.districtId || null,
      cityId: input.cityId || null,
      areaName: input.areaName,
      address: input.address,
      ...pin,
      ...details,
      bathroomType: category.slug === "room-rent" && (input.bathroomType === "ATTACHED" || input.bathroomType === "COMMON") ? input.bathroomType : null,
      ownerName: input.ownerName,
      contactPhone: input.contactPhone,
      whatsapp: input.whatsapp,
      contactPreference: input.contactPreference,
      status,
      durationDays,
      expiresAt: status === "APPROVED" ? existing.expiresAt : null,
      rejectionReason: status === "PENDING" ? null : existing.rejectionReason,
      submittedAt: status === "PENDING" ? new Date() : existing.submittedAt,
      approvedAt: status === "PENDING" && !staff ? null : existing.approvedAt,
      isFeatured: status === "APPROVED" ? existing.isFeatured : false,
    },
    include,
  });
  if (!staff && existing.status === "APPROVED" && status === "PENDING") {
    await prisma.sponsoredContent.updateMany({ where: { targetType: "PROPERTY", targetId: id, isActive: true }, data: { isActive: false } });
  }
  if (status === "PENDING" && existing.status !== "PENDING") {
    await notify(existing.ownerId, { type: "listing_submitted", titleKey: "notify.listingSubmitted.title", bodyKey: "notify.listingSubmitted.body", vars: { title: row.title }, link: "/dashboard/properties" });
    await notifyAdmins({ type: "listing_review", titleKey: "notify.adminListing.title", bodyKey: "notify.adminListing.body", vars: { name: user.name, title: row.title }, link: `/admin/properties/${row.id}` });
  }
  const locale = await viewerLocale();
  const manual = input.titleEn !== undefined || input.titleNe !== undefined || input.descriptionEn !== undefined || input.descriptionNe !== undefined;
  if (manual) {
    await prisma.property.update({
      where: { id },
      data: {
        ...(input.titleEn !== undefined ? { titleEn: input.titleEn.trim() || null } : {}),
        ...(input.titleNe !== undefined ? { titleNe: input.titleNe.trim() || null } : {}),
        ...(input.descriptionEn !== undefined ? { descriptionEn: input.descriptionEn.trim() || null } : {}),
        ...(input.descriptionNe !== undefined ? { descriptionNe: input.descriptionNe.trim() || null } : {}),
        translationStatus: "ready",
        translationError: null,
      },
    });
  } else if (input.title !== existing.title || input.description !== existing.description || (input.areaName || "") !== (existing.areaName || "")) {
    await storeListingCopy(id, { title: input.title, description: input.description, areaName: input.areaName }, locale).catch(() => undefined);
  }
  try {
    await chargeDuration(user.id, durationDays, id, existing.durationDays, input.intent, staff);
  } catch (error) {
    await prisma.property.update({ where: { id }, data: { durationDays: existing.durationDays } }).catch(() => undefined);
    throw error;
  }
  const fresh = await prisma.property.findUniqueOrThrow({ where: { id }, include });
  return toPropertyDetail(fresh, user, null, true, locale);
}

export async function reviewProperty(actor: SessionUser, id: string, raw: unknown) {
  const user = requirePermission(actor, "properties.review");
  const input = parseBody(reviewSchema, raw);
  const existing = await prisma.property.findFirst({ where: { id, deletedAt: null }, include });
  if (!existing) throw new AppError(404, "Not found", "NOT_FOUND");
  if ((input.action === "reject" || input.action === "request_info" || input.action === "suspend") && (input.reason ?? "").trim().length < 3) {
    throw new AppError(422, "A reason is required", "VALIDATION");
  }
  const data: Prisma.PropertyUpdateInput = {};
  const terms = await listingTerms();
  const publishedDays = existing.durationDays && terms.durations.includes(existing.durationDays) ? existing.durationDays : terms.defaultDays;
  if (input.action === "approve") {
    Object.assign(data, {
      status: "APPROVED",
      rejectionReason: null,
      approvedAt: existing.approvedAt ?? new Date(),
      durationDays: publishedDays,
      expiresAt: terms.enabled ? addDays(new Date(), publishedDays) : null,
    });
  }
  if (input.action === "reject") Object.assign(data, { status: "REJECTED", rejectionReason: input.reason, isFeatured: false });
  if (input.action === "request_info") Object.assign(data, { adminNote: input.reason, status: "PENDING" });
  if (input.action === "suspend") Object.assign(data, { status: "SUSPENDED", isFeatured: false, adminNote: input.reason });
  if (input.action === "restore") {
    if (existing.status !== "SUSPENDED") throw new AppError(400, "Only a suspended listing can be restored", "VALIDATION");
    const expired = pastDue(existing.expiresAt, terms.enabled);
    Object.assign(data, { status: expired ? "EXPIRED" : existing.approvedAt ? "APPROVED" : "PENDING" });
  }
  if (input.action === "expire") Object.assign(data, { status: "EXPIRED", isFeatured: false });
  if (input.action === "feature") {
    if (existing.status !== "APPROVED") throw new AppError(400, "Only approved listings can be featured", "VALIDATION");
    data.isFeatured = true;
  }
  if (input.action === "unfeature") data.isFeatured = false;
  const row = await prisma.property.update({ where: { id }, data, include });
  if (input.action === "approve") {
    await prisma.propertyRenewal.updateMany({
      where: { propertyId: id, outcome: "pending" },
      data: { outcome: "applied", expiresAt: row.expiresAt },
    });
  }
  if (["reject", "suspend", "expire"].includes(input.action)) {
    await prisma.sponsoredContent.updateMany({ where: { targetType: "PROPERTY", targetId: id, isActive: true }, data: { isActive: false } });
  }
  await audit(user.id, `property.${input.action}`, "property", id, { reason: input.reason });
  if (input.action === "approve") {
    await notify(existing.ownerId, { type: "listing_approved", titleKey: "notify.listingApproved.title", bodyKey: "notify.listingApproved.body", vars: { title: existing.title }, link: `/property/${existing.slug}` });
  }
  if (input.action === "reject") {
    await notify(existing.ownerId, { type: "listing_rejected", titleKey: "notify.listingRejected.title", bodyKey: "notify.listingRejected.body", vars: { title: existing.title, reason: input.reason ?? "" }, link: `/dashboard/properties/${id}/edit` });
  }
  if (input.action === "request_info") {
    await notify(existing.ownerId, { type: "listing_info", titleKey: "notify.listingInfo.title", bodyKey: "notify.listingInfo.body", vars: { title: existing.title, reason: input.reason ?? "" }, link: `/dashboard/properties/${id}/edit` });
  }
  if (input.action === "suspend") {
    await notify(existing.ownerId, { type: "listing_suspended", titleKey: "notify.listingSuspended.title", bodyKey: "notify.listingSuspended.body", vars: { title: existing.title, reason: input.reason ?? "" }, link: `/dashboard/properties/${id}` });
  }
  return toPropertyDetail(row, user);
}

export async function getProperty(slugOrId: string, viewer: SessionUser | null, countView = false) {
  await expireIfDue();
  const row = await prisma.property.findFirst({
    where: { deletedAt: null, OR: [{ id: slugOrId }, { slug: slugOrId }] },
    include,
    omit: hiddenContact,
  });
  if (!row) return null;
  const reveal = Boolean(viewer && (viewer.id === row.ownerId || viewer.permissions.includes("properties.review")));
  if (reveal) Object.assign(row, await prisma.property.findUnique({ where: { id: row.id }, select: { ownerName: true, contactPhone: true, whatsapp: true, contactPreference: true, address: true, adminNote: true, rejectionReason: true } }));
  const terms = await listingTerms();
  const staff = viewer?.permissions.includes("properties.review");
  const owner = viewer?.id === row.ownerId;
  const live = row.status === "APPROVED" && !pastDue(row.expiresAt, terms.enabled);
  const expired = row.status === "EXPIRED" || (row.status === "APPROVED" && pastDue(row.expiresAt, terms.enabled));
  const saved = viewer ? Boolean(await prisma.propertyFavorite.findUnique({ where: { userId_propertyId: { userId: viewer.id, propertyId: row.id } } })) : false;
  if (!live && !staff && !owner && !(saved && expired)) return null;
  if (countView && live) {
    await prisma.property.update({ where: { id: row.id }, data: { viewCount: { increment: 1 } } });
    await prisma.analyticsEvent.create({ data: { type: "property_view", targetType: "property", targetId: row.id } });
  }
  const sponsored = await sponsoredMap([row.id]);
  return toPropertyDetail(row as Row, viewer, sponsored.get(row.id) ?? null, terms.enabled, await viewerLocale());
}

export async function deleteProperty(actor: SessionUser, id: string) {
  const user = requireUser(actor);
  const existing = await prisma.property.findFirst({ where: { id, deletedAt: null }, include: { images: true } });
  if (!existing) throw new AppError(404, "Not found", "NOT_FOUND");
  ownsOrStaff(user, existing.ownerId, "properties.review");
  await prisma.property.update({ where: { id }, data: { deletedAt: new Date(), status: "SUSPENDED", isFeatured: false } });
  await prisma.sponsoredContent.updateMany({ where: { targetType: "PROPERTY", targetId: id, isActive: true }, data: { isActive: false } });
  if (user.permissions.includes("properties.review")) await audit(user.id, "property.delete", "property", id);
  return { ok: true };
}

export async function addPropertyMedia(actor: SessionUser, id: string, files: { url: string; kind: "image" | "video" }[], coverIndex: number) {
  const user = requireUser(actor);
  const existing = await prisma.property.findFirst({ where: { id, deletedAt: null }, include: { images: true } });
  if (!existing) throw new AppError(404, "Not found", "NOT_FOUND");
  ownsOrStaff(user, existing.ownerId, "properties.review");
  const images = existing.images.filter((image) => !image.isVideo);
  const videos = existing.images.filter((image) => image.isVideo);
  const incomingImages = files.filter((file) => file.kind === "image");
  const incomingVideos = files.filter((file) => file.kind === "video");
  if (images.length + incomingImages.length > 12) throw new AppError(422, "A listing can have up to 12 photos", "VALIDATION");
  if (videos.length + incomingVideos.length > 1) throw new AppError(422, "A listing can have one video", "VALIDATION");
  const created = [];
  for (const [index, file] of files.entries()) {
    created.push(
      await prisma.propertyImage.create({
        data: {
          propertyId: id,
          url: file.url,
          isVideo: file.kind === "video",
          isCover: file.kind === "image" && images.length === 0 && index === coverIndex,
          sortOrder: existing.images.length + index,
        },
      }),
    );
  }
  if (!existing.images.some((image) => image.isCover && !image.isVideo)) {
    const first = created.find((image) => !image.isVideo);
    if (first) await prisma.propertyImage.update({ where: { id: first.id }, data: { isCover: true } });
  }
  return created;
}

export async function removePropertyMedia(actor: SessionUser, id: string, imageId: string) {
  const user = requireUser(actor);
  const image = await prisma.propertyImage.findFirst({ where: { id: imageId, propertyId: id }, include: { property: true } });
  if (!image || image.property.deletedAt) throw new AppError(404, "Not found", "NOT_FOUND");
  ownsOrStaff(user, image.property.ownerId, "properties.review");
  await prisma.propertyImage.delete({ where: { id: imageId } });
  await removeUpload(image.url);
  if (image.isCover) {
    const next = await prisma.propertyImage.findFirst({ where: { propertyId: id, isVideo: false }, orderBy: { sortOrder: "asc" } });
    if (next) await prisma.propertyImage.update({ where: { id: next.id }, data: { isCover: true } });
  }
  return { ok: true };
}

export async function setCover(actor: SessionUser, id: string, imageId: string) {
  const user = requireUser(actor);
  const image = await prisma.propertyImage.findFirst({ where: { id: imageId, propertyId: id, isVideo: false }, include: { property: true } });
  if (!image || image.property.deletedAt) throw new AppError(404, "Not found", "NOT_FOUND");
  ownsOrStaff(user, image.property.ownerId, "properties.review");
  await prisma.propertyImage.updateMany({ where: { propertyId: id }, data: { isCover: false } });
  await prisma.propertyImage.update({ where: { id: imageId }, data: { isCover: true } });
  return { ok: true };
}

export async function toggleFavorite(actor: SessionUser | null, propertyId: string) {
  const user = requireUser(actor);
  if (!propertyId) throw new AppError(422, "Choose a property", "VALIDATION");
  const property = await prisma.property.findFirst({ where: { id: propertyId } });
  if (!property) throw new AppError(404, "Not found", "NOT_FOUND");
  const key = { userId_propertyId: { userId: user.id, propertyId } };
  const existing = await prisma.propertyFavorite.findUnique({ where: key });
  if (existing) {
    await prisma.propertyFavorite.delete({ where: key });
    return { saved: false, count: await favoriteCount(user.id) };
  }
  const terms = await listingTerms();
  const live = property.deletedAt == null && property.status === "APPROVED" && !pastDue(property.expiresAt, terms.enabled);
  if (!live) throw new AppError(404, "Not found", "NOT_FOUND");
  try {
    await prisma.propertyFavorite.create({ data: { userId: user.id, propertyId } });
  } catch (error) {
    if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2002") throw error;
  }
  return { saved: true, count: await favoriteCount(user.id) };
}

export async function listFavorites(actor: SessionUser | null, page = 1, pageSize = 12) {
  const user = requireUser(actor);
  const current = Math.max(1, page);
  const size = Math.min(48, Math.max(1, pageSize));
  const where = { userId: user.id };
  const [total, rows] = await Promise.all([
    prisma.propertyFavorite.count({ where }),
    prisma.propertyFavorite.findMany({
      where,
      include: { property: { include } },
      orderBy: { createdAt: "desc" },
      skip: (current - 1) * size,
      take: size,
    }),
  ]);
  const locale = await viewerLocale();
  const sponsored = await sponsoredMap(rows.map((row) => row.propertyId));
  return {
    items: rows.map((row) => toPropertyCard(row.property, sponsored.get(row.propertyId) ?? null, locale)),
    page: current,
    pageSize: size,
    total,
    pageCount: Math.max(1, Math.ceil(total / size)),
  };
}

export async function favoriteCount(userId: string) {
  return prisma.propertyFavorite.count({ where: { userId } });
}

export async function favoriteIds(userId: string) {
  const rows = await prisma.propertyFavorite.findMany({ where: { userId }, select: { propertyId: true } });
  return rows.map((row) => row.propertyId);
}

export { createInquiry } from "@/server/inquiries";

export async function renewProperty(actor: SessionUser, id: string, raw: unknown) {
  const user = requireUser(actor);
  const input = parseBody(renewListingSchema, raw);
  const terms = await listingTerms();
  assertDuration(input.durationDays, terms);
  const existing = await prisma.property.findFirst({ where: { id, deletedAt: null } });
  if (!existing || existing.ownerId !== user.id) throw new AppError(404, "Not found", "NOT_FOUND");
  if (existing.status === "REJECTED" || existing.status === "SUSPENDED" || existing.status === "DRAFT") {
    throw new AppError(400, "This listing cannot be renewed", "VALIDATION");
  }
  if (existing.status !== "APPROVED" && existing.status !== "EXPIRED" && existing.status !== "PENDING") {
    throw new AppError(400, "This listing cannot be renewed", "VALIDATION");
  }
  const now = new Date();
  const waiting = await prisma.propertyRenewal.findFirst({ where: { propertyId: id, outcome: "pending" } });
  if (waiting) throw new AppError(409, "A renewal is already waiting for approval", "CONFLICT");
  const consumedId = (await isPaidDuration(input.durationDays)) ? await consumeUnlock(user.id, input.durationDays, id) : null;
  let result: { row: Row; fresh: boolean };
  try {
  result = await prisma.$transaction(async (tx) => {
    const current = await tx.property.findFirst({ where: { id, deletedAt: null, ownerId: user.id } });
    if (!current) throw new AppError(404, "Not found", "NOT_FOUND");
    if (current.status === "REJECTED" || current.status === "SUSPENDED" || current.status === "DRAFT") {
      throw new AppError(400, "This listing cannot be renewed", "VALIDATION");
    }
    const recent = await tx.propertyRenewal.findFirst({
      where: { propertyId: id, durationDays: input.durationDays, createdAt: { gt: new Date(now.getTime() - 15_000) } },
      orderBy: { createdAt: "desc" },
    });
    if (recent && recent.outcome !== "pending") return { row: await tx.property.findFirstOrThrow({ where: { id }, include }), fresh: false };
    const openRenewal = await tx.propertyRenewal.findFirst({ where: { propertyId: id, outcome: "pending" } });
    if (openRenewal) throw new AppError(409, "A renewal is already waiting for approval", "CONFLICT");
    if (terms.renewalApproval && current.status !== "PENDING") {
      await tx.property.update({
        where: { id },
        data: { status: "PENDING", durationDays: input.durationDays, expiresAt: null, isFeatured: false, submittedAt: now, rejectionReason: null },
      });
      await tx.propertyRenewal.create({
        data: { propertyId: id, actorId: user.id, durationDays: input.durationDays, previousExpiresAt: current.expiresAt, expiresAt: null, outcome: "pending" },
      });
      return { row: await tx.property.findFirstOrThrow({ where: { id }, include }), fresh: true };
    }
    if (current.status === "PENDING") {
      await tx.property.update({ where: { id }, data: { durationDays: input.durationDays } });
      await tx.propertyRenewal.create({
        data: { propertyId: id, actorId: user.id, durationDays: input.durationDays, previousExpiresAt: current.expiresAt, expiresAt: null, outcome: "applied" },
      });
      return { row: await tx.property.findFirstOrThrow({ where: { id }, include }), fresh: true };
    }
    const base = current.status === "APPROVED" && current.expiresAt && current.expiresAt > now ? current.expiresAt : now;
    const expiresAt = terms.enabled ? addDays(base, input.durationDays) : null;
    const updated = await tx.property.updateMany({
      where: { id, ownerId: user.id, deletedAt: null, status: { in: ["APPROVED", "EXPIRED"] } },
      data: {
        status: "APPROVED",
        durationDays: input.durationDays,
        expiresAt,
        isFeatured: current.status === "APPROVED" ? current.isFeatured : false,
        approvedAt: current.approvedAt ?? now,
      },
    });
    if (updated.count !== 1) throw new AppError(409, "This renewal was already processed", "CONFLICT");
    await tx.propertyRenewal.create({
      data: { propertyId: id, actorId: user.id, durationDays: input.durationDays, previousExpiresAt: current.expiresAt, expiresAt, outcome: "applied" },
    });
    return { row: await tx.property.findFirstOrThrow({ where: { id }, include }), fresh: true };
  });
  } catch (error) {
    if (consumedId) await prisma.listingUnlockRequest.update({ where: { id: consumedId }, data: { status: "APPROVED", propertyId: null } }).catch(() => undefined);
    throw error;
  }
  const renewed = result.row;
  if (result.fresh && renewed.status === "PENDING") {
    await notify(user.id, { type: "listing_submitted", titleKey: "notify.listingSubmitted.title", bodyKey: "notify.listingSubmitted.body", vars: { title: renewed.title }, link: "/dashboard/properties" });
    await notifyAdmins({ type: "listing_review", titleKey: "notify.adminListing.title", bodyKey: "notify.adminListing.body", vars: { name: user.name, title: renewed.title }, link: `/admin/properties/${renewed.id}` });
  } else if (result.fresh && renewed.expiresAt) {
    await notify(user.id, {
      type: "listing_renewed",
      titleKey: "notify.listingRenewed.title",
      bodyKey: "notify.listingRenewed.body",
      vars: { title: renewed.title, date: renewed.expiresAt.toISOString().slice(0, 10) },
      link: "/dashboard/properties",
    });
  }
  if (result.fresh) await audit(user.id, "property.renew", "property", id, { durationDays: input.durationDays, status: renewed.status });
  return toPropertyDetail(renewed, user);
}

export async function extendPropertyExpiry(actor: SessionUser, id: string, isoDate: string) {
  const user = requirePermission(actor, "properties.review");
  const terms = await listingTerms();
  const expiresAt = endOfPlatformDay(isoDate, terms.timezone);
  if (expiresAt.getTime() <= Date.now()) throw new AppError(422, "Choose a future date", "VALIDATION");
  if (expiresAt.getTime() > addDays(new Date(), 365).getTime()) throw new AppError(422, "Choose a date within one year", "VALIDATION");
  const existing = await prisma.property.findFirst({ where: { id, deletedAt: null } });
  if (!existing) throw new AppError(404, "Not found", "NOT_FOUND");
  if (existing.status !== "APPROVED" && existing.status !== "EXPIRED") {
    throw new AppError(400, "Only an active or expired listing can be extended", "VALIDATION");
  }
  const row = await prisma.$transaction(async (tx) => {
    const updated = await tx.property.updateMany({
      where: { id, deletedAt: null, status: { in: ["APPROVED", "EXPIRED"] } },
      data: { status: "APPROVED", expiresAt, approvedAt: existing.approvedAt ?? new Date(), isFeatured: existing.status === "APPROVED" ? existing.isFeatured : false },
    });
    if (updated.count !== 1) throw new AppError(409, "This listing changed before it could be extended", "CONFLICT");
    await tx.propertyRenewal.create({
      data: {
        propertyId: id,
        actorId: user.id,
        durationDays: existing.durationDays ?? terms.defaultDays,
        previousExpiresAt: existing.expiresAt,
        expiresAt,
        outcome: "extended",
      },
    });
    return tx.property.findFirstOrThrow({ where: { id }, include });
  });
  await audit(user.id, "property.extend", "property", id, { expiresAt: expiresAt.toISOString() });
  return toPropertyDetail(row, user, null, terms.enabled);
}

export function propertyExcerpt(text: string) {
  return excerpt(text);
}
