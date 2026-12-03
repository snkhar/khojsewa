import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import { removeUpload } from "@/lib/uploads";
import { parseLayout, referencedImages, sanitizeLayout, type HistoryEntry, type LayoutConfig, type MediaInfo } from "@/lib/builder-config";
import { clearSettingsCache, getAllSettings } from "@/server/settings";
import { listMedia } from "@/server/appearance";

const LIMIT = 60000;

async function put(key: string, value: string) {
  if (value.length > LIMIT) throw new AppError(422, "Configuration is too large", "VALIDATION");
  await prisma.platformSetting.upsert({ where: { key }, update: { value }, create: { key, value } });
  clearSettingsCache();
}

export async function builderState() {
  const settings = await getAllSettings();
  const published = parseLayout(settings.builder_published);
  const draft = settings.builder_draft ? parseLayout(settings.builder_draft) : null;
  const previous = settings.builder_previous ? parseLayout(settings.builder_previous) : null;
  let history: HistoryEntry[] = [];
  try {
    const parsed = JSON.parse(settings.builder_history || "[]") as HistoryEntry[];
    history = Array.isArray(parsed) ? parsed.slice(0, 12).map((item) => ({ at: String(item.at || ""), actor: String(item.actor || ""), summary: String(item.summary || "").slice(0, 160) })) : [];
  } catch {
    history = [];
  }
  return { published, draft, previous: Boolean(settings.builder_previous), history, hasPublished: Boolean(settings.builder_published) };
}

export async function saveDraft(layout: unknown) {
  const clean = sanitizeLayout(layout);
  await put("builder_draft", JSON.stringify(clean));
  return clean;
}

export async function cancelDraft() {
  await prisma.platformSetting.deleteMany({ where: { key: "builder_draft" } });
  clearSettingsCache();
}

export async function publishLayout(actorName: string, layout: unknown) {
  const settings = await getAllSettings();
  const next = sanitizeLayout(layout);
  const currentRaw = settings.builder_published;
  if (currentRaw) await put("builder_previous", currentRaw);
  await put("builder_published", JSON.stringify(next));
  await prisma.platformSetting.deleteMany({ where: { key: "builder_draft" } });
  const history = historyOf(settings.builder_history);
  history.unshift({ at: new Date().toISOString(), actor: actorName, summary: "Published homepage layout" });
  await put("builder_history", JSON.stringify(history.slice(0, 12)));
  clearSettingsCache();
  return next;
}

export async function restorePrevious(actorName: string) {
  const settings = await getAllSettings();
  if (!settings.builder_previous) throw new AppError(404, "No previous published version", "NOT_FOUND");
  const current = settings.builder_published || "";
  await put("builder_published", settings.builder_previous);
  if (current) await put("builder_previous", current);
  else await prisma.platformSetting.deleteMany({ where: { key: "builder_previous" } });
  await prisma.platformSetting.deleteMany({ where: { key: "builder_draft" } });
  const history = historyOf(settings.builder_history);
  history.unshift({ at: new Date().toISOString(), actor: actorName, summary: "Restored the previous published version" });
  await put("builder_history", JSON.stringify(history.slice(0, 12)));
  clearSettingsCache();
  return parseLayout(settings.builder_previous);
}

function historyOf(raw: string | undefined): HistoryEntry[] {
  try {
    const parsed = JSON.parse(raw || "[]") as HistoryEntry[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function publishedLayout(settings: Record<string, string>): LayoutConfig {
  return parseLayout(settings.builder_published);
}

export async function mediaLibrary() {
  const [urls, settings] = await Promise.all([listMedia(), getAllSettings()]);
  const meta = metaOf(settings.media_meta);
  const used = referencedImages(parseLayout(settings.builder_published));
  if (settings.hero_image) used.add(settings.hero_image);
  if (settings.site_favicon) used.add(settings.site_favicon);
  return urls.map((url) => ({
    url,
    category: meta[url]?.category || "general",
    description: meta[url]?.description || "",
    used: used.has(url),
  }));
}

function metaOf(raw: string | undefined) {
  try {
    const parsed = JSON.parse(raw || "{}") as Record<string, MediaInfo>;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export async function saveMediaMeta(url: string, category: string, description: string) {
  if (!/^\/(brand|uploads)\/[a-zA-Z0-9_./-]+$/.test(url)) throw new AppError(422, "Unknown image", "VALIDATION");
  const settings = await getAllSettings();
  const meta = metaOf(settings.media_meta);
  const allowed = new Set(["general", "property", "business", "hero", "footer"]);
  meta[url] = { url, category: allowed.has(category) ? category : "general", description: description.replace(/[<>]/g, "").slice(0, 180) };
  await put("media_meta", JSON.stringify(meta));
}

export async function deleteMedia(url: string, confirm: boolean) {
  if (!url.startsWith("/uploads/")) throw new AppError(422, "This sample image stays in the library", "VALIDATION");
  const settings = await getAllSettings();
  const used = referencedImages(parseLayout(settings.builder_published));
  if (settings.hero_image) used.add(settings.hero_image);
  if (settings.site_favicon) used.add(settings.site_favicon);
  if (used.has(url) && !confirm) throw new AppError(409, "This image is used by the published website. Confirm to remove it.", "CONFLICT");
  await removeUpload(url);
  const meta = metaOf(settings.media_meta);
  delete meta[url];
  await put("media_meta", JSON.stringify(meta));
}
