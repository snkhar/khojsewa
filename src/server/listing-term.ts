import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import type { SessionUser } from "@/lib/types";
import { requirePermission } from "@/server/access";
import { audit } from "@/server/audit";
import { formatDate } from "@/lib/format";
import { clearSettingsCache, getAllSettings, updateSettings } from "@/server/settings";

const DAY = 86_400_000;

export type DurationPlan = {
  days: number;
  tier: "free" | "premium";
  amount: number;
};

export type ListingTerms = {
  enabled: boolean;
  durations: number[];
  plans: DurationPlan[];
  defaultDays: number;
  maxDays: number;
  renewalApproval: boolean;
  warningDays: number[];
  timezone: string;
};

const FALLBACK_DURATIONS = [7, 15, 30, 60, 90];

const FALLBACK = {
  enabled: true,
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

function money(value: unknown) {
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount < 0 || amount > 10000000) return 0;
  return Math.round(amount * 100) / 100;
}

function fallbackPlans(settings: Record<string, string | undefined>, durations: number[]): DurationPlan[] {
  return durations.map((days) => (
    days === 60 || days === 90
      ? { days, tier: "premium" as const, amount: money(settings[`listing_unlock_${days}`]) }
      : { days, tier: "free" as const, amount: 0 }
  ));
}

export function parseDurationPlans(value: string | undefined): DurationPlan[] | null {
  if (!value) return null;
  try {
    const parsed = JSON.parse(value) as unknown;
    if (!Array.isArray(parsed)) return null;
    const map = new Map<number, DurationPlan>();
    for (const item of parsed) {
      if (!item || typeof item !== "object") continue;
      const record = item as { days?: unknown; tier?: unknown; amount?: unknown };
      const days = Number(record.days);
      if (!Number.isInteger(days) || days < 1 || days > 365) continue;
      const tier = record.tier === "premium" ? "premium" : record.tier === "free" ? "free" : null;
      if (!tier) continue;
      map.set(days, { days, tier, amount: tier === "premium" ? money(record.amount) : 0 });
    }
    const plans = [...map.values()].sort((a, b) => a.days - b.days);
    return plans.length ? plans : null;
  } catch {
    return null;
  }
}

export async function listingTerms(): Promise<ListingTerms> {
  const settings = await getAllSettings();
  const stored = parseDurationPlans(settings.listing_duration_plans);
  const durations = stored?.map((plan) => plan.days) ?? numbers(settings.listing_durations, FALLBACK_DURATIONS);
  const maxDays = Math.min(365, Math.max(...durations, Number(settings.listing_duration_max) || FALLBACK.maxDays));
  const source = (stored ?? fallbackPlans(settings, durations)).filter((plan) => plan.days <= maxDays);
  const plans = source.length ? source : fallbackPlans(settings, FALLBACK_DURATIONS);
  const options = plans.map((plan) => plan.days);
  const requested = Number(settings.listing_duration_default);
  const defaultDays = options.includes(requested) ? requested : options.includes(30) ? 30 : options[0];
  const warningDays = numbers(settings.listing_warning_days, FALLBACK.warningDays).filter((day) => day <= 60);
  return {
    enabled: settings.listing_expiration_enabled !== "0",
    durations: options,
    plans,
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
  return formatDate(value, locale, timeZone);
}

function unlockAmount(value: number | undefined) {
  if (value == null) return null;
  if (!Number.isFinite(value) || value < 0 || value > 10000000) throw new AppError(422, "Enter a valid unlock amount", "VALIDATION");
  return (Math.round(value * 100) / 100).toFixed(2);
}

function plansFromInput(plans: { days: number; tier: "free" | "premium"; amount?: number }[], maxDays: number) {
  const seen = new Set<number>();
  const normalized: DurationPlan[] = [];
  for (const plan of plans) {
    if (!Number.isInteger(plan.days) || plan.days < 1 || plan.days > 365) throw new AppError(422, "Enter a valid duration", "VALIDATION");
    if (plan.days > maxDays) throw new AppError(422, "Raise the maximum duration or remove the longer option", "VALIDATION");
    if (seen.has(plan.days)) throw new AppError(422, "Each duration can only be listed once", "VALIDATION");
    seen.add(plan.days);
    const tier = plan.tier === "premium" ? "premium" : "free";
    normalized.push({ days: plan.days, tier, amount: tier === "premium" ? money(plan.amount) : 0 });
  }
  normalized.sort((a, b) => a.days - b.days);
  if (!normalized.length) throw new AppError(422, "Add at least one duration", "VALIDATION");
  return normalized;
}

export async function saveListingTerms(
  actor: SessionUser,
  input: {
    enabled: boolean;
    durations: number[];
    defaultDays: number;
    maxDays: number;
    renewalApproval: boolean;
    warningDays: number[];
    plans?: { days: number; tier: "free" | "premium"; amount?: number }[];
    price60?: number;
    price90?: number;
  },
) {
  requirePermission(actor, "settings.manage");
  const maxDays = Number(input.maxDays);
  if (!Number.isInteger(maxDays) || maxDays < 1 || maxDays > 365) throw new AppError(422, "Maximum duration is invalid", "VALIDATION");
  const configured = input.plans ? plansFromInput(input.plans, maxDays) : null;
  const durations = configured
    ? configured.map((plan) => plan.days)
    : [...new Set(input.durations.filter((day) => Number.isInteger(day) && day > 0 && day <= 365))].sort((a, b) => a - b);
  if (!durations.length) throw new AppError(422, "Add at least one duration", "VALIDATION");
  const allowed = durations.filter((day) => day <= maxDays);
  if (!allowed.length) throw new AppError(422, "Maximum duration excludes every option", "VALIDATION");
  if (!allowed.includes(input.defaultDays)) throw new AppError(422, "Default duration must be one of the options", "VALIDATION");
  const warningDays = [...new Set(input.warningDays.filter((day) => Number.isInteger(day) && day > 0 && day <= 60))].sort((a, b) => b - a);
  if (!warningDays.length) throw new AppError(422, "Add at least one warning period", "VALIDATION");
  const price60 = unlockAmount(input.price60);
  const price90 = unlockAmount(input.price90);
  await updateSettings(actor, {
    listing_expiration_enabled: input.enabled ? "1" : "0",
    listing_durations: allowed.join(","),
    listing_duration_default: String(input.defaultDays),
    listing_duration_max: String(maxDays),
    listing_renewal_approval: input.renewalApproval ? "1" : "0",
    listing_warning_days: warningDays.join(","),
    ...(configured ? { listing_duration_plans: JSON.stringify(configured.filter((plan) => allowed.includes(plan.days))) } : {}),
    ...(price60 != null ? { listing_unlock_60: price60 } : {}),
    ...(price90 != null ? { listing_unlock_90: price90 } : {}),
  });
  clearSettingsCache();
  await audit(actor.id, "listing.expiration.settings", "platform_setting", "listing_expiration", { durations: allowed, plans: configured, defaultDays: input.defaultDays, maxDays });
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
