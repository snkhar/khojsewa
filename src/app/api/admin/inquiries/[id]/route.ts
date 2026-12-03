import { AppError } from "@/lib/errors";
import { assertSameOrigin, fail, ok, readJson, requireActor } from "@/lib/http";
import { moderateInquiry } from "@/server/inquiries";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    const { id } = await context.params;
    const body = await readJson(request) as { action?: string };
    if (body.action !== "close" && body.action !== "reopen" && body.action !== "flag") throw new AppError(422, "Invalid action", "VALIDATION");
    return ok(await moderateInquiry(await requireActor(request), id, body.action));
  } catch (error) {
    return fail(error);
  }
}
