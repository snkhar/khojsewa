import { afterAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import { toSessionUser } from "@/server/access";
import { registerUser } from "@/server/account";
import { createProperty, reviewProperty } from "@/server/properties";
import { createInquiry, getInquiry, listInquiries, markInquiryRead, sendInquiryMessage, setInquiryStatus } from "@/server/inquiries";

const stamp = Date.now();

async function session(email: string) {
  const user = await prisma.user.findUniqueOrThrow({
    where: { email },
    include: { role: { include: { permissions: { include: { permission: true } } } } },
  });
  return toSessionUser(user);
}

describe("property inquiries", () => {
  afterAll(async () => {
    await prisma.property.updateMany({
      where: { title: { contains: String(stamp) } },
      data: { status: "EXPIRED", expiresAt: new Date(Date.now() - 86_400_000) },
    });
  });

  it("stores a thread, notifies the owner, and blocks other users", async () => {
    const ownerEmail = `inq-owner-${stamp}@example.com`;
    const seekerEmail = `inq-seeker-${stamp}@example.com`;
    const strangerEmail = `inq-stranger-${stamp}@example.com`;
    await registerUser({ name: "Inquiry Owner", email: ownerEmail, phone: "9801300001", password: "Secret123", confirmPassword: "Secret123" }, "en");
    await registerUser({ name: "Inquiry Seeker", email: seekerEmail, phone: "9801300002", password: "Secret123", confirmPassword: "Secret123" }, "ne");
    await registerUser({ name: "Inquiry Stranger", email: strangerEmail, phone: "9801300003", password: "Secret123", confirmPassword: "Secret123" }, "en");
    const owner = await session(ownerEmail);
    const seeker = await session(seekerEmail);
    const stranger = await session(strangerEmail);
    const admin = await session("admin@khojsewa.local");
    const category = await prisma.propertyCategory.findFirstOrThrow({ where: { slug: "house-rent" } });
    const created = await createProperty(owner, {
      title: `Inquiry house ${stamp}`,
      description: "A clean tested house with enough description for validation rules.",
      price: 22000,
      negotiable: false,
      bedrooms: 2,
      bathrooms: 1,
      kitchens: 1,
      parking: false,
      furnished: "UNFURNISHED",
      ownerName: "Inquiry Owner",
      contactPhone: "9801300001",
      intent: "submit",
      categoryId: category.id,
      listingType: "RENT",
      durationDays: 30,
    });
    await reviewProperty(admin, created.id, { action: "approve" });

    const first = await createInquiry(seeker, { propertyId: created.id, message: "Is this house still available for a family?", name: seeker.name, email: seeker.email, phone: seeker.phone, preferredContact: "MESSAGES" });
    expect(first.reference).toMatch(/^KS\d{8}-/);
    const saved = await prisma.propertyInquiry.findUniqueOrThrow({ where: { id: first.id } });
    expect(saved.status).toBe("NEW");
    expect(saved.userId).toBe(seeker.id);
    const notice = await prisma.notification.findFirst({ where: { userId: owner.id, type: "inquiry", link: { contains: first.id } } });
    expect(notice).toBeTruthy();

    await expect(createInquiry(seeker, { propertyId: created.id, message: "Is this house still available for a family?" })).rejects.toMatchObject({ code: "DUPLICATE" });
    await expect(createInquiry(owner, { propertyId: created.id, message: "I should not inquire on my own listing." })).rejects.toBeInstanceOf(AppError);
    await expect(sendInquiryMessage(seeker, first.id, { message: " " })).rejects.toBeInstanceOf(AppError);
    await expect(getInquiry(stranger, first.id)).rejects.toMatchObject({ status: 404 });

    await sendInquiryMessage(owner, first.id, { message: "Yes, it is available this month." });
    const replied = await getInquiry(seeker, first.id);
    expect(replied.status).toBe("RESPONDED");
    expect(replied.messages).toHaveLength(2);
    expect(replied.messages[1]?.mine).toBe(false);
    const ownerView = await listInquiries(owner, { box: "received" });
    expect(ownerView.items.some((item) => item.id === first.id)).toBe(true);
    expect(ownerView.items.find((item) => item.id === first.id)?.person.name).toBe(seeker.name);
    expect(ownerView.items.find((item) => item.id === first.id)?.unread).toBeGreaterThan(0);
    await markInquiryRead(owner, first.id);
    const ownerRead = await listInquiries(owner, { box: "received" });
    expect(ownerRead.items.find((item) => item.id === first.id)?.unread).toBe(0);

    const beforeRead = await listInquiries(seeker, { box: "sent", filter: "replies" });
    expect(beforeRead.items.some((item) => item.id === first.id)).toBe(true);
    await markInquiryRead(seeker, first.id);
    const afterRead = await listInquiries(seeker, { box: "sent", filter: "replies" });
    expect(afterRead.items.some((item) => item.id === first.id)).toBe(false);

    await sendInquiryMessage(seeker, first.id, { message: "Thank you, I will visit on Saturday." });
    const continued = await getInquiry(owner, first.id);
    expect(continued.status).toBe("IN_PROGRESS");
    await setInquiryStatus(owner, first.id, { status: "CLOSED" });
    const closed = await getInquiry(seeker, first.id);
    expect(closed.status).toBe("CLOSED");
    await expect(sendInquiryMessage(seeker, first.id, { message: "One more question." })).rejects.toMatchObject({ status: 400 });
    await setInquiryStatus(seeker, first.id, { status: "IN_PROGRESS" });
    const reopened = await getInquiry(owner, first.id);
    expect(reopened.status).toBe("IN_PROGRESS");
    await expect(setInquiryStatus(stranger, first.id, { status: "CLOSED" })).rejects.toMatchObject({ status: 404 });
  });
});
