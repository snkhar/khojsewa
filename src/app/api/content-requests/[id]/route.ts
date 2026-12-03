import { assertSameOrigin, fail, ok, readJson, requireActor } from "@/lib/http";
import { getContentRequest, updateContentRequest } from "@/server/content-requests";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    return ok({ request: await getContentRequest(await requireActor(request), id) });
  } catch (error) {
    return fail(error);
  }
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    const { id } = await context.params;
    const body = (await readJson(request)) as Record<string, unknown>;
    return ok({ request: await updateContentRequest(await requireActor(request), id, body) });
  } catch (error) {
    return fail(error);
  }
}
