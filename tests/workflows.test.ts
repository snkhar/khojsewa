import { afterAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import { dictionaries } from "@/i18n/dictionaries";
import { toSessionUser } from "@/server/access";
import { registerUser } from "@/server/account";
import { createBusiness, reviewBusiness } from "@/server/businesses";
import { createContentRequest, updateContentRequest } from "@/server/content-requests";
import { expireStale } from "@/server/expire";
import { createPost, reviewPost } from "@/server/posts";
import { createProperty, getProperty, listProperties, reviewProperty, updateProperty } from "@/server/properties";
import { getAllSettings } from "@/server/settings";
import { createSponsorship, listSponsorships } from "@/server/sponsored";
import { AppError } from "@/lib/errors";

const stamp = Date.now();

async function session(email: string) {
  const user = await prisma.user.findUniqueOrThrow({
    where: { email },
    include: { role: { include: { permissions: { include: { permission: true } } } } },
  });
  return toSessionUser(user);
}

const propertyInput = {
  title: `Test house ${stamp}`,
  description: "A clean tested house with enough description for validation rules.",
  price: 25000,
  negotiable: true,
  bedrooms: 2,
  bathrooms: 1,
  kitchens: 1,
  parking: true,
  furnished: "SEMI_FURNISHED" as const,
  ownerName: "Test Owner",
  contactPhone: "9801234567",
  intent: "submit" as const,
};

describe("critical workflows", () => {
  it("keeps Nepali and English dictionaries aligned", () => {
    expect(Object.keys(dictionaries.ne).sort()).toEqual(Object.keys(dictionaries.en).sort());
  });

  it("hides a listing until an admin approves it", async () => {
    const email = `approve-${stamp}@example.com`;
    await registerUser({ name: "Approve User", email, phone: "9801000001", password: "Secret123", confirmPassword: "Secret123" }, "ne");
    const user = await session(email);
    const admin = await session("admin@khojsewa.local");
    const category = await prisma.propertyCategory.findFirstOrThrow({ where: { slug: "house-rent" } });
    const created = await createProperty(user, { ...propertyInput, categoryId: category.id, listingType: "RENT" });
    expect(created.status).toBe("PENDING");
    expect(await getProperty(created.slug, null)).toBeNull();
    await reviewProperty(admin, created.id, { action: "approve" });
    const visible = await getProperty(created.slug, null);
    expect(visible?.status).toBe("APPROVED");
    expect(visible?.contactPhone).toBeNull();
  });

  it("shows a rejection reason and lets the owner resubmit", async () => {
    const email = `reject-${stamp}@example.com`;
    await registerUser({ name: "Reject User", email, phone: "9801000002", password: "Secret123", confirmPassword: "Secret123" }, "en");
    const user = await session(email);
    const admin = await session("admin@khojsewa.local");
    const category = await prisma.propertyCategory.findFirstOrThrow({ where: { slug: "room-rent" } });
    const created = await createProperty(user, { ...propertyInput, title: `Rejected room ${stamp}`, categoryId: category.id, listingType: "RENT" });
    await reviewProperty(admin, created.id, { action: "reject", reason: "Photo of the entrance is missing." });
    const owned = await getProperty(created.id, user);
    expect(owned?.status).toBe("REJECTED");
    expect(owned?.rejectionReason).toContain("entrance");
    const resubmitted = await updateProperty(user, created.id, { ...propertyInput, title: `Rejected room ${stamp}`, categoryId: category.id, listingType: "RENT", intent: "submit" });
    expect(resubmitted.status).toBe("PENDING");
    expect(resubmitted.rejectionReason).toBeNull();
  });

  it("publishes a business offer only after approval", async () => {
    const email = `biz-${stamp}@example.com`;
    await registerUser({ name: "Business User", email, phone: "9801000003", password: "Secret123", confirmPassword: "Secret123" }, "ne");
    const user = await session(email);
    const admin = await session("admin@khojsewa.local");
    const category = await prisma.businessCategory.findFirstOrThrow({ where: { slug: "restaurants" } });
    const business = await createBusiness(user, {
      name: `Cafe ${stamp}`,
      categoryId: category.id,
      description: "A neighbourhood cafe serving tea, coffee, and short eats.",
      phone: "9801000003",
      intent: "submit",
    });
    expect(business.status).toBe("PENDING");
    const post = await createPost(user, {
      businessId: business.id,
      type: "SPECIAL_OFFER",
      title: `Lunch offer ${stamp}`,
      description: "Set lunch available this week for nearby offices.",
      intent: "submit",
    });
    await expect(reviewPost(admin, post.id, { action: "approve" })).rejects.toBeInstanceOf(AppError);
    await reviewBusiness(admin, business.id, { action: "approve" });
    await reviewPost(admin, post.id, { action: "approve" });
    const listed = await listProperties({ q: "not-used" });
    expect(listed.total).toBeGreaterThanOrEqual(0);
    const { items } = await import("@/server/posts").then((mod) => mod.listPosts({ q: `Lunch offer ${stamp}` }));
    expect(items.some((item) => item.id === post.id)).toBe(true);
  });

  it("sponsors only approved content and orders by priority", async () => {
    const admin = await session("admin@khojsewa.local");
    const email = `ad-${stamp}@example.com`;
    await registerUser({ name: "Ad User", email, phone: "9801000004", password: "Secret123", confirmPassword: "Secret123" }, "ne");
    const user = await session(email);
    const category = await prisma.propertyCategory.findFirstOrThrow({ where: { slug: "house-sale" } });
    const created = await createProperty(user, { ...propertyInput, title: `Sponsored house ${stamp}`, price: 5000000, categoryId: category.id, listingType: "SALE" });
    await expect(createSponsorship(admin, {
      targetType: "PROPERTY",
      targetId: created.id,
      placement: "HOMEPAGE_LISTINGS",
      priority: 1,
      startDate: new Date().toISOString(),
      endDate: new Date(Date.now() + 86400000).toISOString(),
      isActive: true,
    })).rejects.toBeInstanceOf(AppError);
    await reviewProperty(admin, created.id, { action: "approve" });
    const high = await createSponsorship(admin, {
      targetType: "PROPERTY",
      targetId: created.id,
      placement: "SPONSORED_PROPERTIES",
      priority: 1,
      startDate: new Date().toISOString(),
      endDate: new Date(Date.now() + 86400000).toISOString(),
      isActive: true,
    });
    const rows = await listSponsorships({ placement: "SPONSORED_PROPERTIES", active: true });
    expect(rows[0]?.priority).toBeLessThanOrEqual(rows.at(-1)?.priority ?? 3);
    expect(rows.some((row) => row.id === high.id)).toBe(true);
  });

  it("records a video request at the configured NPR price", async () => {
    const settings = await getAllSettings();
    expect(settings.video_price).toBe("3000");
    expect(settings.platform_name).toBe("KhojSewa");
    const admin = await session("admin@khojsewa.local");
    const request = await createContentRequest(null, {
      businessName: `Video Shop ${stamp}`,
      contactName: "Sita",
      phone: "9801000005",
      category: "Grocery",
      location: "Kathmandu",
      offering: "Daily groceries and household goods for the neighbourhood.",
    });
    expect(request.requestCode).toContain("KS-V-");
    expect(request.listedPrice).toBe(3000);
    expect(request.status).toBe("NEW");
    const updated = await updateContentRequest(admin, request.id, {
      status: "PUBLISHED",
      publishedVideoUrl: "https://example.com/video",
      agreedPrice: 3000,
    });
    expect(updated.status).toBe("PUBLISHED");
    expect(updated.publishedVideoUrl).toBe("https://example.com/video");
  });

  it("filters properties by price, bedrooms, and keyword", async () => {
    const result = await listProperties({ q: `Test house ${stamp}`, minPrice: 20000, maxPrice: 30000, bedrooms: 2, listingType: "RENT" });
    expect(result.items.some((item) => item.title === `Test house ${stamp}`)).toBe(true);
    const excluded = await listProperties({ q: `Test house ${stamp}`, maxPrice: 1000 });
    expect(excluded.items).toHaveLength(0);
  });

  it("blocks cross-user edits and non-admin reviews", async () => {
    const ownerEmail = `owner-${stamp}@example.com`;
    const otherEmail = `other-${stamp}@example.com`;
    await registerUser({ name: "Owner", email: ownerEmail, phone: "9801000006", password: "Secret123", confirmPassword: "Secret123" }, "ne");
    await registerUser({ name: "Other", email: otherEmail, phone: "9801000007", password: "Secret123", confirmPassword: "Secret123" }, "ne");
    const owner = await session(ownerEmail);
    const other = await session(otherEmail);
    const category = await prisma.propertyCategory.findFirstOrThrow({ where: { slug: "shop-rent" } });
    const created = await createProperty(owner, { ...propertyInput, title: `Protected shop ${stamp}`, categoryId: category.id, listingType: "RENT" });
    await expect(updateProperty(other, created.id, { ...propertyInput, title: `Protected shop ${stamp}`, categoryId: category.id, listingType: "RENT", intent: "submit" })).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(reviewProperty(other, created.id, { action: "approve" })).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("expires offers and sponsorships without unpublishing the property", async () => {
    const admin = await session("admin@khojsewa.local");
    const email = `expire-${stamp}@example.com`;
    await registerUser({ name: "Expire User", email, phone: "9801000008", password: "Secret123", confirmPassword: "Secret123" }, "ne");
    const user = await session(email);
    const propertyCategory = await prisma.propertyCategory.findFirstOrThrow({ where: { slug: "land-sale" } });
    const property = await createProperty(user, { ...propertyInput, title: `Land ${stamp}`, price: 900000, categoryId: propertyCategory.id, listingType: "SALE" });
    await reviewProperty(admin, property.id, { action: "approve" });
    const businessCategory = await prisma.businessCategory.findFirstOrThrow({ where: { slug: "grocery" } });
    const business = await createBusiness(user, { name: `Store ${stamp}`, categoryId: businessCategory.id, description: "A grocery store with fresh vegetables and daily staples.", phone: "9801000008", intent: "submit" });
    await reviewBusiness(admin, business.id, { action: "approve" });
    const post = await createPost(user, { businessId: business.id, type: "DISCOUNT", title: `Old discount ${stamp}`, description: "A discount that should expire immediately.", endDate: "2000-01-01", intent: "submit" });
    await reviewPost(admin, post.id, { action: "approve" });
    const ad = await createSponsorship(admin, {
      targetType: "PROPERTY",
      targetId: property.id,
      placement: "HOMEPAGE_LISTINGS",
      priority: 3,
      startDate: new Date(Date.now() - 86400000).toISOString(),
      endDate: new Date(Date.now() - 1000).toISOString(),
      isActive: true,
    });
    await expireStale();
    const expiredPost = await prisma.businessPost.findUniqueOrThrow({ where: { id: post.id } });
    const expiredAd = await prisma.sponsoredContent.findUniqueOrThrow({ where: { id: ad.id } });
    const stillLive = await prisma.property.findUniqueOrThrow({ where: { id: property.id } });
    expect(expiredPost.status).toBe("EXPIRED");
    expect(expiredAd.isActive).toBe(false);
    expect(stillLive.status).toBe("APPROVED");
  });
});

afterAll(async () => {
  const users = await prisma.user.findMany({ where: { email: { contains: `${stamp}@example.com` } }, select: { id: true } });
  const ids = users.map((user) => user.id);
  const properties = await prisma.property.findMany({ where: { ownerId: { in: ids } }, select: { id: true } });
  await prisma.sponsoredContent.deleteMany({ where: { targetId: { in: properties.map((item) => item.id) } } });
  await prisma.property.deleteMany({ where: { ownerId: { in: ids } } });
  await prisma.business.deleteMany({ where: { ownerId: { in: ids } } });
  await prisma.contentServiceRequest.deleteMany({ where: { phone: { startsWith: "980100000" } } });
  await prisma.user.deleteMany({ where: { id: { in: ids } } });
  await prisma.$disconnect();
});
