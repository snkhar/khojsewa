import { prisma } from "@/lib/prisma";
import { publishedSeo } from "@/server/seo";
import { readEmailConfig } from "@/server/notify-store";

export async function systemHealth() {
  let database = false;
  try {
    await prisma.$queryRaw`SELECT 1`;
    database = true;
  } catch {
    database = false;
  }
  const [queued, failed, processing] = await Promise.all([
    prisma.notificationJob.count({ where: { status: "QUEUED" } }),
    prisma.notificationJob.count({ where: { status: "FAILED" } }),
    prisma.notificationJob.count({ where: { status: "PROCESSING" } }),
  ]);
  const seo = await publishedSeo();
  const email = await readEmailConfig();
  const warnings = [
    process.env.CRON_SECRET ? "" : "cron",
    (process.env.AUTH_SECRET || "").length >= 32 ? "" : "auth",
    seo.canonicalDomain ? "" : "domain",
    email.enabled ? "" : "email",
  ].filter(Boolean);
  return { database, queued, failed, processing, warnings };
}
