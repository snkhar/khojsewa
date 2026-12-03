import { assertSameOrigin, fail, ok, requireActor } from "@/lib/http";
import { AppError } from "@/lib/errors";
import { requirePermission } from "@/server/access";
import { publishSeo, resetPropertySeo, restoreSeo, savePropertySeo, saveSeoDraft } from "@/server/seo";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const actor = requirePermission(await requireActor(request), "settings.manage");
    const body = await request.json().catch(() => ({})) as Record<string, unknown>;
    const action = typeof body.action === "string" ? body.action : "";
    if (action === "save") return ok(await saveSeoDraft(actor, body.config));
    if (action === "publish") return ok(await publishSeo(actor));
    if (action === "restore") return ok(await restoreSeo(actor));
    if (action === "save-property") return ok(await savePropertySeo(actor, String(body.propertyId || ""), body));
    if (action === "reset-property") return ok(await resetPropertySeo(actor, String(body.propertyId || "")));
    throw new AppError(422, "Unknown action", "VALIDATION");
  } catch (error) {
    return fail(error);
  }
}
