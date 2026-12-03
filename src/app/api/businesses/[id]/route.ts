import { actorFrom, assertSameOrigin, fail, ok, readJson, requireActor } from "@/lib/http";
import { deleteBusiness, getBusiness, updateBusiness } from "@/server/businesses";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    return ok({ business: await getBusiness(id, await actorFrom(request)) });
  } catch (error) {
    return fail(error);
  }
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    const { id } = await context.params;
    return ok({ business: await updateBusiness(await requireActor(request), id, await readJson(request)) });
  } catch (error) {
    return fail(error);
  }
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    const { id } = await context.params;
    return ok(await deleteBusiness(await requireActor(request), id));
  } catch (error) {
    return fail(error);
  }
}
