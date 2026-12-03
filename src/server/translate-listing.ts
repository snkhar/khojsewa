import { prisma } from "@/lib/prisma";
import { detectCopyLocale, sourceCopy, translateText, translationConfigured, type CopyLocale } from "@/server/listing-copy";

export async function storeListingCopy(id: string, input: { title: string; description: string; areaName?: string | null }, uiLocale: CopyLocale) {
  const sample = `${input.title}\n${input.description}`;
  const source = detectCopyLocale(sample, uiLocale);
  const target: CopyLocale = source === "en" ? "ne" : "en";
  const [titleOut, descriptionOut, areaOut] = await Promise.all([
    translateText(input.title, source, target),
    translateText(input.description, source, target),
    input.areaName ? translateText(input.areaName, source, target) : Promise.resolve(null),
  ]);
  const title = sourceCopy(source, input.title, titleOut);
  const description = sourceCopy(source, input.description, descriptionOut);
  const area = input.areaName ? sourceCopy(source, input.areaName, areaOut) : { en: null, ne: null };
  const ready = Boolean(titleOut && descriptionOut);
  await prisma.property.update({
    where: { id },
    data: {
      titleEn: title.en,
      titleNe: title.ne,
      descriptionEn: description.en,
      descriptionNe: description.ne,
      areaNameEn: area.en,
      areaNameNe: area.ne,
      contentLocale: source,
      translationStatus: ready ? "ready" : translationConfigured() ? "failed" : "skipped",
      translationError: ready ? null : translationConfigured() ? "The translation provider did not return text." : "Translation provider is not configured.",
    },
  });
}

export async function backfillListingCopy(limit = 20) {
  const rows = await prisma.property.findMany({
    where: { deletedAt: null, OR: [{ translationStatus: null }, { translationStatus: "failed" }, { translationStatus: "skipped" }] },
    select: { id: true, title: true, description: true, areaName: true, contentLocale: true },
    take: Math.min(50, Math.max(1, limit)),
    orderBy: { createdAt: "asc" },
  });
  let done = 0;
  for (const row of rows) {
    await storeListingCopy(row.id, row, row.contentLocale === "en" ? "en" : "ne");
    done += 1;
  }
  return { processed: done, configured: translationConfigured() };
}
