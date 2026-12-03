import { afterAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import { toSessionUser } from "@/server/access";
import { registerUser } from "@/server/account";
import { expireStale, holdExpireTimer } from "@/server/expire";
import { getHomeData } from "@/server/home";
import { clearSettingsCache } from "@/server/settings";
import { listingTerms, saveListingTerms } from "@/server/listing-term";
import { createInquiry, createProperty, extendPropertyExpiry, getProperty, listProperties, renewProperty, reviewProperty } from "@/server/properties";

const stamp = Date.now();
const settingKeys = [
  "listing_expiration_enabled",
  "listing_durations",
  "listing_duration_default",
  "listing_duration_max",
  "listing_renewal_approval",
  "listing_warning_days",
];

async function session(email: string) {
  const user = await prisma.user.findUniqueOrThrow({
    where: { email },
    include: { role: { include: { permissions: { include: { permission: true } } } } },
  });
  return toSessionUser(user);
}

const base = {
  description: "A clean tested house with enough description for validation rules.",
  price: 25000,
  negotiable: true,
  bedrooms: 2,
  bathrooms: 1,
  kitchens: 1,
  parking: true,
  furnished: "SEMI_FURNISHED" as const,
  ownerName: "Duration Owner",
  contactPhone: "9801234567",
  intent: "submit" as const,
};

describe("listing duration and renewal", () => {
  const preserved: { id: string; status: string; expiresAt: Date | null }[] = [];

  afterAll(async () => {
    await prisma.platformSetting.deleteMany({ where: { key: { in: settingKeys } } });
    clearSettingsCache();
    for (const row of preserved) {
      const current = await prisma.property.findUnique({ where: { id: row.id }, select: { status: true, expiresAt: true } });
      expect(current?.status).toBe(row.status);
      expect(current?.expiresAt?.toISOString() ?? null).toBe(row.expiresAt?.toISOString() ?? null);
    }
    const fixtureTitles = ["Seven day house ", "Thirty day house ", "Ninety day house ", "Hidden expired ", "Renewal approval ", "Warn soon ", "Bad duration "];
    await prisma.property.updateMany({
      where: {
        status: "APPROVED",
        deletedAt: null,
        OR: [{ title: { contains: String(stamp) } }, ...fixtureTitles.map((title) => ({ title: { startsWith: title } }))],
      },
      data: { status: "EXPIRED", isFeatured: false, expiresAt: new Date(Date.now() - 86_400_000) },
    });
  });

  it("keeps existing listing expiration values unchanged", async () => {
    const rows = await prisma.property.findMany({ take: 5, select: { id: true, status: true, expiresAt: true } });
    preserved.push(...rows);
    expect(rows.length).toBeGreaterThan(0);
  });

  it("starts the clock on approval and rejects an unsupported duration", async () => {
    const email = `duration-${stamp}@example.com`;
    await registerUser({ name: "Duration User", email, phone: "9801100001", password: "Secret123", confirmPassword: "Secret123" }, "ne");
    const user = await session(email);
    const admin = await session("admin@khojsewa.local");
    const category = await prisma.propertyCategory.findFirstOrThrow({ where: { slug: "house-rent" } });
    await expect(createProperty(user, { ...base, title: `Bad duration ${stamp}`, categoryId: category.id, listingType: "RENT", durationDays: 45 })).rejects.toBeInstanceOf(AppError);

    const created = await createProperty(user, { ...base, title: `Seven day house ${stamp}`, categoryId: category.id, listingType: "RENT", durationDays: 7 });
    expect(created.status).toBe("PENDING");
    expect(created.durationDays).toBe(7);
    expect(created.expiresAt).toBeNull();
    expect(await getProperty(created.slug, null)).toBeNull();

    const approved = await reviewProperty(admin, created.id, { action: "approve" });
    expect(approved.id).toBe(created.id);
    expect(approved.status).toBe("APPROVED");
    const stored = await prisma.property.findUniqueOrThrow({ where: { id: created.id } });
    expect(stored.expiresAt).toBeTruthy();
    const span = (stored.expiresAt!.getTime() - Date.now()) / 86_400_000;
    expect(span).toBeGreaterThan(6.9);
    expect(span).toBeLessThan(7.1);

    const month = await createProperty(user, { ...base, title: `Thirty day house ${stamp}`, categoryId: category.id, listingType: "RENT", durationDays: 30 });
    await reviewProperty(admin, month.id, { action: "approve" });
    const monthRow = await prisma.property.findUniqueOrThrow({ where: { id: month.id } });
    expect(Math.round((monthRow.expiresAt!.getTime() - Date.now()) / 86_400_000)).toBe(30);

    await prisma.listingUnlockRequest.create({ data: { userId: user.id, days: 90, amount: 900, currency: "NPR", status: "APPROVED" } });
    const quarter = await createProperty(user, { ...base, title: `Ninety day house ${stamp}`, categoryId: category.id, listingType: "SALE", durationDays: 90 });
    await reviewProperty(admin, quarter.id, { action: "approve" });
    const quarterRow = await prisma.property.findUniqueOrThrow({ where: { id: quarter.id } });
    expect(Math.round((quarterRow.expiresAt!.getTime() - Date.now()) / 86_400_000)).toBe(90);
  });

  it("hides a past-due listing before the scheduled job flips its status", async () => {
    const email = `duration-${stamp}@example.com`;
    const user = await session(email);
    const admin = await session("admin@khojsewa.local");
    const category = await prisma.propertyCategory.findFirstOrThrow({ where: { slug: "room-rent" } });
    const created = await createProperty(user, { ...base, title: `Hidden expired ${stamp}`, categoryId: category.id, listingType: "RENT", durationDays: 7 });
    await reviewProperty(admin, created.id, { action: "approve" });
    await prisma.property.update({ where: { id: created.id }, data: { status: "APPROVED", expiresAt: new Date(Date.now() - 60_000) } });
    holdExpireTimer();
    const listed = await listProperties({ q: `Hidden expired ${stamp}`, listingType: "RENT" });
    expect(listed.items.some((item) => item.id === created.id)).toBe(false);
    const stillApproved = await prisma.property.findUniqueOrThrow({ where: { id: created.id } });
    expect(stillApproved.status).toBe("APPROVED");
    const home = await getHomeData();
    expect([...home.rent, ...home.sale].some((item) => item.id === created.id)).toBe(false);
    expect(await getProperty(created.slug, null)).toBeNull();
    const other = `duration-buyer-${stamp}@example.com`;
    await registerUser({ name: "Duration Buyer", email: other, phone: "9801100002", password: "Secret123", confirmPassword: "Secret123" }, "en");
    await expect(createInquiry(await session(other), { propertyId: created.id, message: "Is this room still available today?" })).rejects.toBeInstanceOf(AppError);

    await expireStale();
    const expired = await prisma.property.findUniqueOrThrow({ where: { id: created.id } });
    expect(expired.status).toBe("EXPIRED");
    expect(expired.deletedAt).toBeNull();
    const notices = await prisma.notification.count({ where: { userId: user.id, type: "listing_expired", link: `/dashboard/properties/${created.id}` } });
    expect(notices).toBe(1);
    await expireStale();
    const again = await prisma.notification.count({ where: { userId: user.id, type: "listing_expired", link: `/dashboard/properties/${created.id}` } });
    expect(again).toBe(1);
    const owned = await getProperty(created.id, user);
    expect(owned?.id).toBe(created.id);
    expect(owned?.status).toBe("EXPIRED");
  });

  it("renews the same property and blocks other owners, bad durations, and rejected listings", async () => {
    const user = await session(`duration-${stamp}@example.com`);
    const other = await session(`duration-buyer-${stamp}@example.com`);
    const admin = await session("admin@khojsewa.local");
    const row = await prisma.property.findFirstOrThrow({ where: { title: `Hidden expired ${stamp}` } });
    const before = await prisma.property.count();
    const renewed = await renewProperty(user, row.id, { durationDays: 15 });
    expect(renewed.id).toBe(row.id);
    expect(renewed.status).toBe("APPROVED");
    expect(await prisma.property.count()).toBe(before);
    const stored = await prisma.property.findUniqueOrThrow({ where: { id: row.id } });
    expect(stored.ownerId).toBe(user.id);
    expect(stored.expiresAt!.getTime()).toBeGreaterThan(Date.now() + 14 * 86_400_000);
    const history = await prisma.propertyRenewal.count({ where: { propertyId: row.id, outcome: "applied" } });
    await renewProperty(user, row.id, { durationDays: 15 });
    expect(await prisma.propertyRenewal.count({ where: { propertyId: row.id, outcome: "applied" } })).toBe(history);

    await expect(renewProperty(other, row.id, { durationDays: 15 })).rejects.toMatchObject({ status: 404 });
    await expect(renewProperty(user, row.id, { durationDays: 45 })).rejects.toMatchObject({ status: 422 });
    await reviewProperty(admin, row.id, { action: "reject", reason: "Needs a clearer photo." });
    await expect(renewProperty(user, row.id, { durationDays: 30 })).rejects.toMatchObject({ status: 400 });
  });

  it("keeps a renewal hidden until approval when that policy is on", async () => {
    const user = await session(`duration-${stamp}@example.com`);
    const admin = await session("admin@khojsewa.local");
    const terms = await listingTerms();
    const category = await prisma.propertyCategory.findFirstOrThrow({ where: { slug: "land-sale" } });
    const created = await createProperty(user, { ...base, title: `Renewal approval ${stamp}`, categoryId: category.id, listingType: "SALE", durationDays: 30 });
    await reviewProperty(admin, created.id, { action: "approve" });
    await prisma.property.update({ where: { id: created.id }, data: { status: "EXPIRED", expiresAt: new Date(Date.now() - 86_400_000) } });
    try {
      await saveListingTerms(admin, { ...terms, renewalApproval: true });
      await prisma.listingUnlockRequest.create({ data: { userId: user.id, days: 60, amount: 500, currency: "NPR", status: "APPROVED" } });
      const pending = await renewProperty(user, created.id, { durationDays: 60 });
      expect(pending.id).toBe(created.id);
      expect(pending.status).toBe("PENDING");
      expect(await getProperty(created.slug, null)).toBeNull();
      await expect(renewProperty(user, created.id, { durationDays: 60 })).rejects.toMatchObject({ status: 409 });
      const approved = await reviewProperty(admin, created.id, { action: "approve" });
      expect(approved.status).toBe("APPROVED");
      const stored = await prisma.property.findUniqueOrThrow({ where: { id: created.id } });
      expect(stored.ownerId).toBe(user.id);
      expect(Math.round((stored.expiresAt!.getTime() - Date.now()) / 86_400_000)).toBe(60);
    } finally {
      await saveListingTerms(admin, { ...terms, renewalApproval: false });
    }
  });

  it("warns once and lets an admin extend the date", async () => {
    const user = await session(`duration-${stamp}@example.com`);
    const admin = await session("admin@khojsewa.local");
    const category = await prisma.propertyCategory.findFirstOrThrow({ where: { slug: "house-sale" } });
    const created = await createProperty(user, { ...base, title: `Warn soon ${stamp}`, categoryId: category.id, listingType: "SALE", durationDays: 30 });
    await reviewProperty(admin, created.id, { action: "approve" });
    await prisma.property.update({ where: { id: created.id }, data: { expiresAt: new Date(Date.now() + 2 * 86_400_000) } });
    await expireStale();
    await expireStale();
    const warnings = await prisma.notification.count({ where: { userId: user.id, type: "listing_warn_3", link: `/dashboard/properties/${created.id}` } });
    expect(warnings).toBe(1);
    const extended = await extendPropertyExpiry(admin, created.id, "2027-06-15");
    expect(extended.id).toBe(created.id);
    expect(extended.status).toBe("APPROVED");
    const history = await prisma.propertyRenewal.findFirst({ where: { propertyId: created.id, outcome: "extended" } });
    expect(history?.expiresAt?.toISOString().startsWith("2027-06-15")).toBe(true);
  });
});
