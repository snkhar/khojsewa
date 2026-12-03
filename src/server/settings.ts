import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import { layoutCss, parseLayout } from "@/lib/builder-config";
import { heroConfig, themeCss } from "@/lib/theme";
import { requirePermission } from "@/server/access";
import { ensureAppearance } from "@/server/appearance";
import { normalizePwa, publicPwa, readPwa } from "@/server/pwa";
import type { SessionUser } from "@/lib/types";

const DEFAULTS: Record<string, string> = {
  platform_name: "KhojSewa",
  currency: "NPR",
  timezone: "Asia/Kathmandu",
  default_locale: "ne",
  enabled_locales: "ne,en",
  video_price: "3000",
  request_prefix: "KS",
  email_provider: "log",
  sms_provider: "log",
  push_provider: "expo",
};

let cache: { at: number; data: Record<string, string> } | null = null;

export function clearSettingsCache() {
  cache = null;
}

export async function getAllSettings() {
  await ensureAppearance();
  if (cache && Date.now() - cache.at < 5000) return cache.data;
  const rows = await prisma.platformSetting.findMany();
  const data = { ...DEFAULTS };
  for (const row of rows) data[row.key] = row.value;
  cache = { at: Date.now(), data };
  return data;
}

export async function getPublicSettings(locale: string) {
  const settings = await getAllSettings();
  const platformName = settings.platform_name || "KhojSewa";
  const lang = locale === "en" ? "en" : "ne";
  const pick = (key: string) => (settings[`${key}_${lang}`] || settings[`${key}_en`] || "").replaceAll("{name}", platformName);
  let why: { title: string; body: string }[] = [];
  try {
    const parsed = JSON.parse(settings.why_points || "[]") as {
      title_en?: string;
      title_ne?: string;
      body_en?: string;
      body_ne?: string;
    }[];
    why = parsed.map((item) => ({
      title: (lang === "en" ? item.title_en : item.title_ne) || item.title_en || "",
      body: ((lang === "en" ? item.body_en : item.body_ne) || item.body_en || "").replaceAll("{name}", platformName),
    }));
  } catch {
    why = [];
  }
  const price = Number(settings.video_price);
  return {
    platformName,
    currency: settings.currency || "NPR",
    timezone: settings.timezone || "Asia/Kathmandu",
    videoPrice: Number.isFinite(price) && price > 0 ? price : 3000,
    heroTitle: pick("hero_title"),
    heroSubtitle: pick("hero_subtitle"),
    videoHeadline: pick("video_headline"),
    videoDescription: pick("video_description"),
    metaDescription: pick("meta_description"),
    why,
    requestPrefix: settings.request_prefix || "KS",
    defaultLocale: settings.default_locale || "ne",
    enabledLocales: (settings.enabled_locales || "ne,en")
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean),
    emailProvider: settings.email_provider || "log",
    smsProvider: settings.sms_provider || "log",
    themeCss: themeCss(settings),
    hero: heroConfig(settings),
    searchLabel: pick("hero_search_label"),
    favicon: /^\/(brand|uploads)\/[a-zA-Z0-9_./-]+$/.test(settings.site_favicon || "") ? settings.site_favicon : "",
    layout: parseLayout(settings.builder_published),
    layoutCss: layoutCss(parseLayout(settings.builder_published)),
    pwa: publicPwa(readPwa(settings.pwa_config)),
  };
}

export async function updateSettings(actor: SessionUser, entries: Record<string, string>) {
  requirePermission(actor, "settings.manage");
  if (entries.platform_name != null && !entries.platform_name.trim()) {
    throw new AppError(422, "Platform name is required", "VALIDATION");
  }
  if (entries.video_price != null && !(Number(entries.video_price) > 0)) {
    throw new AppError(422, "Video price must be greater than zero", "VALIDATION");
  }
  if (entries.currency != null && !/^[A-Z]{3}$/.test(entries.currency)) {
    throw new AppError(422, "Currency must be a 3-letter code", "VALIDATION");
  }
  if (entries.pwa_config != null) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(entries.pwa_config);
    } catch {
      throw new AppError(422, "PWA settings are invalid", "VALIDATION");
    }
    entries.pwa_config = JSON.stringify(normalizePwa(parsed));
  }
  for (const [key, value] of Object.entries(entries)) {
    if (!/^[a-z0-9_]+$/.test(key)) continue;
    await prisma.platformSetting.upsert({
      where: { key },
      update: { value: String(value).slice(0, 20000) },
      create: { key, value: String(value).slice(0, 20000) },
    });
  }
  clearSettingsCache();
  return getAllSettings();
}
