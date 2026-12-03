import { assertSameOrigin, fail, ok, readJson, requireActor } from "@/lib/http";
import { runBulk } from "@/server/bulk";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    return ok(await runBulk(await requireActor(request), await readJson(request)));
  } catch (error) {
    return fail(error);
  }
}
