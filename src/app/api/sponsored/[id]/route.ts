import { assertSameOrigin, fail, ok, readJson, requireActor } from "@/lib/http";
import { updateSponsorship } from "@/server/sponsored";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    const { id } = await context.params;
    return ok({ sponsorship: await updateSponsorship(await requireActor(request), id, await readJson(request)) });
  } catch (error) {
    return fail(error);
  }
}
