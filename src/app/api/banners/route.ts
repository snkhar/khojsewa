import { assertSameOrigin, fail, ok, readJson, requireActor } from "@/lib/http";
import { requirePermission } from "@/server/access";
import { prisma } from "@/lib/prisma";
import { audit } from "@/server/audit";
import { sanitizeText } from "@/lib/sanitize";

export async function GET() {
  return ok({ banners: await prisma.banner.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } }) });
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const actor = requirePermission(await requireActor(request), "settings.manage");
    const body = (await readJson(request)) as { title?: string; subtitle?: string; linkUrl?: string };
    const title = sanitizeText(body.title || "");
    if (title.length < 2) return ok({ ok: false });
    const link = (body.linkUrl || "").trim();
    if (link && !/^https?:\/\/|^\//.test(link)) return ok({ ok: false });
    const banner = await prisma.banner.create({ data: { title, subtitle: sanitizeText(body.subtitle || ""), linkUrl: link || null } });
    await audit(actor.id, "banner.create", "banner", banner.id);
    return ok({ banner }, 201);
  } catch (error) {
    return fail(error);
  }
}
