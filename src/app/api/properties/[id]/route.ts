import { actorFrom, assertSameOrigin, fail, ok, readJson, requireActor } from "@/lib/http";
import { deleteProperty, getProperty, updateProperty } from "@/server/properties";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const property = await getProperty(id, await actorFrom(request), false);
    if (!property) return ok({ property: null });
    return ok({ property });
  } catch (error) {
    return fail(error);
  }
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    const { id } = await context.params;
    const property = await updateProperty(await requireActor(request), id, await readJson(request));
    return ok({ property });
  } catch (error) {
    return fail(error);
  }
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    const { id } = await context.params;
    return ok(await deleteProperty(await requireActor(request), id));
  } catch (error) {
    return fail(error);
  }
}
