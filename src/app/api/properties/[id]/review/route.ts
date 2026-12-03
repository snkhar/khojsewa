import { assertSameOrigin, fail, ok, readJson, requireActor } from "@/lib/http";
import { reviewProperty } from "@/server/properties";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    const { id } = await context.params;
    const property = await reviewProperty(await requireActor(request), id, await readJson(request));
    return ok({ property });
  } catch (error) {
    return fail(error);
  }
}
