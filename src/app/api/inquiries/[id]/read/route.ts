import { assertSameOrigin, fail, ok, requireActor } from "@/lib/http";
import { markInquiryRead } from "@/server/inquiries";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    const { id } = await context.params;
    return ok(await markInquiryRead(await requireActor(request), id));
  } catch (error) {
    return fail(error);
  }
}
