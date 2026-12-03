import { assertSameOrigin, fail, ok, readJson, requireActor } from "@/lib/http";
import { createInquiry, listInquiries } from "@/server/inquiries";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    return ok(await listInquiries(await requireActor(request), Object.fromEntries(url.searchParams)));
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    return ok(await createInquiry(await requireActor(request), await readJson(request)), 201);
  } catch (error) {
    return fail(error);
  }
}
