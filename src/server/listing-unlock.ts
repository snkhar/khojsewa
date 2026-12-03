import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import type { SessionUser } from "@/lib/types";
import { requirePermission, requireUser } from "@/server/access";
import { audit } from "@/server/audit";
import { getAllSettings } from "@/server/settings";
import { listingTerms } from "@/server/listing-term";
import { notify, notifyAdmins } from "@/server/notify";

const quiet = { channels: { inApp: true, email: false, sms: false } };

export async function isPaidDuration(days: number) {
  const terms = await listingTerms();
  return terms.plans.some((plan) => plan.days === days && plan.tier === "premium");
}

export async function durationUnlocks(userId: string) {
  const [terms, settings] = await Promise.all([listingTerms(), getAllSettings()]);
  const premium = terms.plans.filter((plan) => plan.tier === "premium");
  if (!premium.length) return [];
  const rows = await prisma.listingUnlockRequest.findMany({
    where: { userId, days: { in: premium.map((plan) => plan.days) }, status: { in: ["PENDING", "APPROVED"] } },
    orderBy: { createdAt: "desc" },
  });
  const currency = settings.currency || "NPR";
  return premium.map((plan) => {
    const mine = rows.filter((row) => row.days === plan.days);
    const state = mine.some((row) => row.status === "APPROVED") ? "approved" as const : mine.some((row) => row.status === "PENDING") ? "pending" as const : "locked" as const;
    return { days: plan.days, amount: plan.amount, currency, state };
  });
}

export async function requestDurationUnlock(actor: SessionUser, days: number) {
  const user = requireUser(actor);
  const [terms, settings] = await Promise.all([listingTerms(), getAllSettings()]);
  const plan = terms.plans.find((item) => item.days === days);
  if (!plan || plan.tier !== "premium") throw new AppError(422, "This duration does not need an unlock", "VALIDATION");
  const amount = plan.amount;
  if (!(amount > 0)) throw new AppError(422, "The admin has not set a price for this duration yet", "VALIDATION");
  const open = await prisma.listingUnlockRequest.findFirst({
    where: { userId: user.id, days, status: { in: ["PENDING", "APPROVED"] } },
  });
  if (open?.status === "APPROVED") throw new AppError(409, "This duration is already unlocked", "CONFLICT");
  if (open) throw new AppError(409, "A request for this duration is already waiting", "CONFLICT");
  const row = await prisma.listingUnlockRequest.create({
    data: { userId: user.id, days, amount, currency: settings.currency || "NPR", status: "PENDING" },
  });
  await notifyAdmins({
    type: "listing_unlock_request",
    titleKey: "notify.unlockRequest.title",
    bodyKey: "notify.unlockRequest.body",
    vars: { name: user.name, days, amount },
    link: "/admin/properties/expiration",
  }, quiet);
  await audit(user.id, "listing.unlock_request", "listing_unlock", row.id, { days, amount });
  return row;
}

export async function listUnlockRequests() {
  return prisma.listingUnlockRequest.findMany({
    where: { status: { in: ["PENDING", "APPROVED", "REJECTED"] } },
    orderBy: { createdAt: "desc" },
    take: 40,
    include: { user: { select: { name: true, email: true } } },
  });
}

export async function reviewDurationUnlock(actor: SessionUser, input: { id: string; action: "approve" | "reject" | "amount"; amount?: number }) {
  const user = requirePermission(actor, "properties.review");
  const existing = await prisma.listingUnlockRequest.findUnique({ where: { id: input.id }, include: { user: { select: { name: true } } } });
  if (!existing || existing.status === "USED") throw new AppError(404, "Not found", "NOT_FOUND");
  if (input.action === "amount") {
    const amount = roundedAmount(input.amount);
    if (!(amount > 0)) throw new AppError(422, "Enter an amount greater than zero", "VALIDATION");
    const row = await prisma.listingUnlockRequest.update({ where: { id: existing.id }, data: { amount } });
    await audit(user.id, "listing.unlock_amount", "listing_unlock", row.id, { amount });
    return row;
  }
  if (input.action === "approve") {
    const amount = input.amount != null ? roundedAmount(input.amount) : Number(existing.amount);
    if (!(amount > 0)) throw new AppError(422, "Set an amount before approving", "VALIDATION");
    const row = await prisma.listingUnlockRequest.update({ where: { id: existing.id }, data: { status: "APPROVED", amount } });
    await notify(existing.userId, {
      type: "listing_unlock_approved",
      titleKey: "notify.unlockApproved.title",
      bodyKey: "notify.unlockApproved.body",
      vars: { days: existing.days, amount },
      link: "/dashboard/properties/new",
    }, quiet);
    await audit(user.id, "listing.unlock_approve", "listing_unlock", row.id, { days: existing.days });
    return row;
  }
  const row = await prisma.listingUnlockRequest.update({ where: { id: existing.id }, data: { status: "REJECTED" } });
  await notify(existing.userId, {
    type: "listing_unlock_rejected",
    titleKey: "notify.unlockRejected.title",
    bodyKey: "notify.unlockRejected.body",
    vars: { days: existing.days },
    link: "/dashboard/properties/new",
  }, quiet);
  await audit(user.id, "listing.unlock_reject", "listing_unlock", row.id, { days: existing.days });
  return row;
}

export async function assertApprovedUnlock(userId: string, days: number) {
  const row = await prisma.listingUnlockRequest.findFirst({ where: { userId, days, status: "APPROVED" } });
  if (!row) throw new AppError(422, "Request an unlock before using this duration", "VALIDATION");
}

export async function consumeUnlock(userId: string, days: number, propertyId: string) {
  const row = await prisma.listingUnlockRequest.findFirst({
    where: { userId, days, status: "APPROVED" },
    orderBy: { createdAt: "asc" },
  });
  if (!row) throw new AppError(422, "Request an unlock before using this duration", "VALIDATION");
  const updated = await prisma.listingUnlockRequest.updateMany({
    where: { id: row.id, status: "APPROVED" },
    data: { status: "USED", propertyId },
  });
  if (!updated.count) throw new AppError(422, "Request an unlock before using this duration", "VALIDATION");
  return row.id;
}

function roundedAmount(value: number | undefined) {
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount < 0 || amount > 10000000) return 0;
  return Math.round(amount * 100) / 100;
}

export async function chargeDuration(userId: string, days: number, propertyId: string, previousDays: number | null, intent: "draft" | "submit", staff: boolean) {
  if (staff || !(await isPaidDuration(days))) return;
  const used = await prisma.listingUnlockRequest.findFirst({ where: { userId, propertyId, days, status: "USED" } });
  if (used && previousDays === days) return;
  if (intent === "draft") {
    await assertApprovedUnlock(userId, days);
    return;
  }
  await consumeUnlock(userId, days, propertyId);
}
