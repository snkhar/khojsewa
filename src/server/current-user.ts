import { cache } from "react";
import { cookies, headers } from "next/headers";
import { chooseLocale } from "@/lib/locale-choice";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth-token";
import { toSessionUser } from "@/server/access";
import { dictionaries } from "@/i18n/dictionaries";
import { translate } from "@/i18n/translate";
import { getAllSettings, getPublicSettings } from "@/server/settings";

export async function getCurrentUser() {
  const jar = await cookies();
  const token = jar.get("ks_session")?.value;
  if (!token) return null;
  try {
    const payload = await verifyToken(token);
    const user = await prisma.user.findFirst({
      where: { id: payload.sub, deletedAt: null, status: "ACTIVE" },
      include: { role: { include: { permissions: { include: { permission: true } } } } },
    });
    if (!user || user.tokenVersion !== payload.tv) return null;
    return toSessionUser(user);
  } catch {
    return null;
  }
}

export async function getLocale() {
  const jar = await cookies();
  const settings = await getAllSettings();
  const enabled = (settings.enabled_locales || "ne,en").split(",").map((item) => item.trim()).filter(Boolean);
  const fallback = enabled.includes(settings.default_locale) ? settings.default_locale : enabled[0] || "ne";
  let requested: string | null = null;
  try {
    requested = (await headers()).get("x-khojsewa-locale");
  } catch {
    requested = null;
  }
  return chooseLocale(jar.get("locale")?.value, requested, enabled, fallback);
}

export async function getMessages(locale: string) {
  const lang = locale === "en" ? "en" : "ne";
  const base = { ...(dictionaries[lang] ?? dictionaries.en) };
  const rows = await prisma.translation.findMany({ where: { locale } });
  for (const row of rows) base[row.key] = row.value;
  return base;
}

export const getI18n = cache(async function getI18n() {
  const locale = await getLocale();
  const [messages, settings, user] = await Promise.all([getMessages(locale), getPublicSettings(locale), getCurrentUser()]);
  const t = (key: string, vars?: Record<string, string | number>) => translate(locale, key, vars, messages);
  return { locale, messages, settings, user, t };
});
