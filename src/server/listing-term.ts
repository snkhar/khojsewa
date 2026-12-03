import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import type { SessionUser } from "@/lib/types";
import { requirePermission } from "@/server/access";
import { audit } from "@/server/audit";
import { clearSettingsCache, getAllSettings, updateSettings } from "@/server/settings";

const DAY = 86_400_000;

export type ListingTerms = {
  enabled: boolean;
  durations: number[];
  defaultDays: number;
  maxDays: number;
  renewalApproval: boolean;
  warningDays: number[];
  timezone: string;
};

const FALLBACK: ListingTerms = {
  enabled: true,
  durations: [7, 15, 30, 60, 90],
  defaultDays: 30,
  maxDays: 90,
  renewalApproval: false,
  warningDays: [7, 3],
  timezone: "Asia/Kathmandu",
};

function numbers(value: string | undefined, fallback: number[]) {
  const parsed = (value || "")
    .split(",")
    .map((item) => Number(item.trim()))
    .filter((item) => Number.isInteger(item) && item > 0 && item <= 365);
  return [...new Set(parsed)].sort((a, b) => a - b).length ? [...new Set(parsed)].sort((a, b) => a - b) : fallback;
}

export async function listingTerms(): Promise<ListingTerms> {
  const settings = await getAllSettings();
  const durations = numbers(settings.listing_durations, FALLBACK.durations);
  const maxDays = Math.min(365, Math.max(...durations, Number(settings.listing_duration_max) || FALLBACK.maxDays));
  const allowed = durations.filter((day) => day <= maxDays);
  const options = allowed.length ? allowed : FALLBACK.durations;
  const requested = Number(settings.listing_duration_default);
  const defaultDays = options.includes(requested) ? requested : options.includes(30) ? 30 : options[0];
  const warningDays = numbers(settings.listing_warning_days, FALLBACK.warningDays).filter((day) => day <= 60);
  return {
    enabled: settings.listing_expiration_enabled !== "0",
    durations: options,
    defaultDays,
    maxDays: Math.max(...options),
    renewalApproval: settings.listing_renewal_approval === "1",
    warningDays: warningDays.length ? warningDays : FALLBACK.warningDays,
    timezone: settings.timezone || FALLBACK.timezone,
  };
}

export function assertDuration(days: number, terms: ListingTerms) {
  if (!Number.isInteger(days) || days < 1 || days > terms.maxDays || !terms.durations.includes(days)) {
    throw new AppError(422, "Choose an allowed listing duration", "VALIDATION");
  }
}

export function addDays(from: Date, days: number) {
  return new Date(from.getTime() + days * DAY);
}

export function remainingDays(expiresAt: Date | null, now = new Date()) {
  if (!expiresAt) return null;
  return Math.ceil((expiresAt.getTime() - now.getTime()) / DAY);
}

export function pastDue(expiresAt: Date | null, enabled: boolean, now = new Date()) {
  return enabled && expiresAt != null && expiresAt.getTime() <= now.getTime();
}

export async function livePropertyWhere(now = new Date()): Promise<Prisma.PropertyWhereInput> {
  const terms = await listingTerms();
  const base: Prisma.PropertyWhereInput = { deletedAt: null, status: "APPROVED" };
  if (!terms.enabled) return base;
  return { ...base, OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] };
}

export function endOfPlatformDay(isoDate: string, timeZone: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) throw new AppError(422, "Choose a valid date", "VALIDATION");
  const offset = timeZone === "Asia/Kathmandu" ? "+05:45" : "+05:45";
  const date = new Date(`${isoDate}T23:59:59${offset}`);
  if (Number.isNaN(date.getTime())) throw new AppError(422, "Choose a valid date", "VALIDATION");
  return date;
}

export function formatPlatformDate(value: Date | null, locale: string, timeZone: string) {
  if (!value) return "";
  return new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "ne-NP", { timeZone, dateStyle: "medium" }).format(value);
}

export async function saveListingTerms(
  actor: SessionUser,
  input: { enabled: boolean; durations: number[]; defaultDays: number; maxDays: number; renewalApproval: boolean; warningDays: number[] },
) {
  requirePermission(actor, "settings.manage");
  const durations = [...new Set(input.durations.filter((day) => Number.isInteger(day) && day > 0 && day <= 365))].sort((a, b) => a - b);
  if (!durations.length) throw new AppError(422, "Add at least one duration", "VALIDATION");
  const maxDays = Number(input.maxDays);
  if (!Number.isInteger(maxDays) || maxDays < 1 || maxDays > 365) throw new AppError(422, "Maximum duration is invalid", "VALIDATION");
  const allowed = durations.filter((day) => day <= maxDays);
  if (!allowed.length) throw new AppError(422, "Maximum duration excludes every option", "VALIDATION");
  if (!allowed.includes(input.defaultDays)) throw new AppError(422, "Default duration must be one of the options", "VALIDATION");
  const warningDays = [...new Set(input.warningDays.filter((day) => Number.isInteger(day) && day > 0 && day <= 60))].sort((a, b) => b - a);
  if (!warningDays.length) throw new AppError(422, "Add at least one warning period", "VALIDATION");
  await updateSettings(actor, {
    listing_expiration_enabled: input.enabled ? "1" : "0",
    listing_durations: allowed.join(","),
    listing_duration_default: String(input.defaultDays),
    listing_duration_max: String(maxDays),
    listing_renewal_approval: input.renewalApproval ? "1" : "0",
    listing_warning_days: warningDays.join(","),
  });
  clearSettingsCache();
  await audit(actor.id, "listing.expiration.settings", "platform_setting", "listing_expiration", { durations: allowed, defaultDays: input.defaultDays, maxDays });
  return listingTerms();
}

export async function listingExpirationBoard() {
  const terms = await listingTerms();
  const now = new Date();
  const windowDays = Math.max(...terms.warningDays, 7);
  const soon = addDays(now, windowDays);
  const select = { id: true, title: true, slug: true, status: true, durationDays: true, expiresAt: true, approvedAt: true, ownerId: true };
  const [active, expiring, expired, history] = await Promise.all([
    prisma.property.findMany({
      where: { deletedAt: null, status: "APPROVED", OR: [{ expiresAt: null }, { expiresAt: { gt: soon } }] },
      select,
      orderBy: { expiresAt: "asc" },
      take: 25,
    }),
    prisma.property.findMany({
      where: { deletedAt: null, status: "APPROVED", expiresAt: { gt: now, lte: soon } },
      select,
      orderBy: { expiresAt: "asc" },
      take: 25,
    }),
    prisma.property.findMany({
      where: { deletedAt: null, status: "EXPIRED" },
      select,
      orderBy: { expiresAt: "desc" },
      take: 25,
    }),
    prisma.propertyRenewal.findMany({
      orderBy: { createdAt: "desc" },
      take: 30,
      include: { property: { select: { id: true, title: true } } },
    }),
  ]);
  return { terms, active, expiring, expired, history, now };
}
