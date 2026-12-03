import { assertSameOrigin, fail, ok, readJson, requireActor } from "@/lib/http";
import { reviewBusiness } from "@/server/businesses";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    const { id } = await context.params;
    return ok({ business: await reviewBusiness(await requireActor(request), id, await readJson(request)) });
  } catch (error) {
    return fail(error);
  }
}
