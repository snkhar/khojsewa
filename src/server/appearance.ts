import { readdir } from "fs/promises";
import path from "path";
import { prisma } from "@/lib/prisma";
import { APPEARANCE_DEFAULTS } from "@/lib/theme";

const OLD_SUBTITLES: Record<string, string> = {
  hero_subtitle_en: "Explore properties, discover local businesses, and find the opportunities that connect you to your community.",
  hero_subtitle_ne: "सम्पत्ति हेर्नुहोस्, स्थानीय व्यवसाय पत्ता लगाउनुहोस्, र समुदायसँग जोड्ने अवसर भेट्नुहोस्।",
};

const PREVIOUS_SUBTITLES = new Set([
  "Explore properties, discover local businesses, and find the best opportunities around you.",
  "Explore properties, discover local businesses, and find the best deals around you.",
  "सम्पत्ति हेर्नुहोस्, स्थानीय व्यवसाय पत्ता लगाउनुहोस्, र वरपरका उत्तम अफर भेट्नुहोस्।",
]);

let ready: Promise<void> | null = null;

export function ensureAppearance() {
  if (!ready) ready = writeMissing().catch((error) => {
    ready = null;
    throw error;
  });
  return ready;
}

async function writeMissing() {
  const keys = [...Object.keys(APPEARANCE_DEFAULTS), ...Object.keys(OLD_SUBTITLES)];
  const rows = await prisma.platformSetting.findMany({ where: { key: { in: keys } } });
  const have = new Map(rows.map((row) => [row.key, row.value]));
  for (const [key, value] of Object.entries(APPEARANCE_DEFAULTS)) {
    if (have.has(key)) continue;
    await prisma.platformSetting.create({ data: { key, value } });
  }
  for (const [key, value] of Object.entries(OLD_SUBTITLES)) {
    const current = have.get(key);
    if (current && PREVIOUS_SUBTITLES.has(current)) {
      await prisma.platformSetting.update({ where: { key }, data: { value } });
    }
  }
}

export async function listMedia() {
  const found = new Set<string>(["/brand/kathmandu-future.jpg"]);
  await walk(path.join(process.cwd(), "public", "uploads"), found);
  return [...found].slice(0, 80);
}

async function walk(folder: string, found: Set<string>, depth = 0) {
  if (depth > 4 || found.size >= 80) return;
  const entries = await readdir(folder, { withFileTypes: true }).catch(() => []);
  for (const entry of entries) {
    if (found.size >= 80) return;
    const full = path.join(folder, entry.name);
    if (entry.isDirectory()) {
      await walk(full, found, depth + 1);
      continue;
    }
    if (!/\.(jpe?g|png|webp|gif)$/i.test(entry.name)) continue;
    const relative = path.relative(path.join(process.cwd(), "public"), full).split(path.sep).join("/");
    if (!relative.startsWith("uploads/")) continue;
    found.add(`/${relative}`);
  }
}
