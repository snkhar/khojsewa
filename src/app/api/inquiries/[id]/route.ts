import { fail, ok, requireActor } from "@/lib/http";
import { getInquiry } from "@/server/inquiries";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    return ok(await getInquiry(await requireActor(_request), id));
  } catch (error) {
    return fail(error);
  }
}
