import { assertSameOrigin, fail, ok, readJson, requireActor } from "@/lib/http";
import { sendInquiryMessage } from "@/server/inquiries";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    const { id } = await context.params;
    return ok(await sendInquiryMessage(await requireActor(request), id, await readJson(request)), 201);
  } catch (error) {
    return fail(error);
  }
}
