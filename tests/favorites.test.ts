import { afterAll, describe, expect, it } from "vitest";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import { toSessionUser } from "@/server/access";
import { registerUser } from "@/server/account";
import { favoriteCount, listFavorites, reviewProperty, toggleFavorite, createProperty } from "@/server/properties";

const stamp = Date.now();

async function session(email: string) {
  const user = await prisma.user.findUniqueOrThrow({
    where: { email },
    include: { role: { include: { permissions: { include: { permission: true } } } } },
  });
  return toSessionUser(user);
}

describe("property favourites", () => {
  afterAll(async () => {
    await prisma.property.updateMany({
      where: { title: { contains: String(stamp) }, status: "APPROVED", deletedAt: null },
      data: { status: "EXPIRED", isFeatured: false, expiresAt: new Date(Date.now() - 86_400_000) },
    });
  });

  it("stores one favourite per user and keeps an expired listing visible to its owner", async () => {
    const email = `fav-${stamp}@example.com`;
    const otherEmail = `fav-other-${stamp}@example.com`;
    await registerUser({ name: "Favourite User", email, phone: "9801200001", password: "Secret123", confirmPassword: "Secret123" }, "en");
    await registerUser({ name: "Other User", email: otherEmail, phone: "9801200002", password: "Secret123", confirmPassword: "Secret123" }, "ne");
    const user = await session(email);
    const other = await session(otherEmail);
    const admin = await session("admin@khojsewa.local");
    const category = await prisma.propertyCategory.findFirstOrThrow({ where: { slug: "house-rent" } });
    const created = await createProperty(user, {
      title: `Favourite house ${stamp}`,
      description: "A clean tested house with enough description for validation rules.",
      price: 18000,
      negotiable: false,
      bedrooms: 2,
      bathrooms: 1,
      kitchens: 1,
      parking: false,
      furnished: "UNFURNISHED",
      ownerName: "Favourite Owner",
      contactPhone: "9801234567",
      intent: "submit",
      categoryId: category.id,
      listingType: "RENT",
      durationDays: 30,
    });
    await reviewProperty(admin, created.id, { action: "approve" });

    await expect(toggleFavorite(null, created.id)).rejects.toBeInstanceOf(AppError);
    const saved = await toggleFavorite(user, created.id);
    expect(saved).toEqual({ saved: true, count: 1 });
    const otherSaved = await toggleFavorite(other, created.id);
    expect(otherSaved).toEqual({ saved: true, count: 1 });
    await expect(prisma.propertyFavorite.create({ data: { userId: user.id, propertyId: created.id } })).rejects.toBeInstanceOf(Prisma.PrismaClientKnownRequestError);

    const mine = await listFavorites(user);
    const theirs = await listFavorites(other);
    expect(mine.items.map((item) => item.id)).toEqual([created.id]);
    expect(theirs.items.map((item) => item.id)).toEqual([created.id]);
    expect(mine.total).toBe(1);
    expect(await favoriteCount(user.id)).toBe(1);

    await prisma.property.update({ where: { id: created.id }, data: { status: "EXPIRED", expiresAt: new Date(Date.now() - 60_000) } });
    const expired = await listFavorites(user);
    expect(expired.total).toBe(1);
    expect(expired.items[0]?.status).toBe("EXPIRED");
    const removed = await toggleFavorite(user, created.id);
    expect(removed).toMatchObject({ saved: false, count: 0 });
    await expect(toggleFavorite(user, created.id)).rejects.toMatchObject({ status: 404 });
  });
});
