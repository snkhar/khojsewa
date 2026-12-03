import { prisma } from "@/lib/prisma";

export async function rateLimit(key: string, limit: number, windowMs: number) {
  const safeKey = key.slice(0, 180);
  const now = new Date();
  try {
    const row = await prisma.rateBucket.findUnique({ where: { key: safeKey } });
    if (!row || now.getTime() - row.windowStart.getTime() >= windowMs) {
      await prisma.rateBucket.upsert({
        where: { key: safeKey },
        create: { key: safeKey, windowStart: now, count: 1 },
        update: { windowStart: now, count: 1 },
      });
      return true;
    }
    if (row.count >= limit) return false;
    const updated = await prisma.rateBucket.updateMany({
      where: { key: safeKey, count: { lt: limit }, windowStart: row.windowStart },
      data: { count: { increment: 1 } },
    });
    if (Math.random() < 0.02) {
      await prisma.rateBucket.deleteMany({ where: { updatedAt: { lt: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000) } } });
    }
    return updated.count > 0;
  } catch {
    console.error("rate-limit store unavailable");
    return false;
  }
}
