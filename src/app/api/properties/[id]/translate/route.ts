import { assertSameOrigin, fail, ok, requireActor } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import { ownsOrStaff } from "@/server/access";
import { storeListingCopy } from "@/server/translate-listing";
import { getLocale } from "@/server/current-user";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    const actor = await requireActor(request);
    const { id } = await context.params;
    const property = await prisma.property.findFirst({ where: { id, deletedAt: null } });
    if (!property) throw new AppError(404, "Not found", "NOT_FOUND");
    ownsOrStaff(actor, property.ownerId, "properties.review");
    const locale = await getLocale();
    await storeListingCopy(property.id, property, locale === "en" ? "en" : "ne");
    return ok({ ok: true });
  } catch (error) {
    return fail(error);
  }
}
