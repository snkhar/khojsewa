import { assertSameOrigin, fail, ok, readJson, requireActor } from "@/lib/http";
import { setInquiryStatus } from "@/server/inquiries";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    const { id } = await context.params;
    return ok(await setInquiryStatus(await requireActor(request), id, await readJson(request)));
  } catch (error) {
    return fail(error);
  }
}
