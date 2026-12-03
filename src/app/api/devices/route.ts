import { assertSameOrigin, fail, ok, readJson, requireActor } from "@/lib/http";
import { registerDevice } from "@/server/push";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const user = await requireActor(request);
    const body = (await readJson(request)) as { token?: string; platform?: string };
    if (!body.token || body.token.length < 10) return ok({ ok: false });
    await registerDevice(user.id, body.token.slice(0, 255), (body.platform || "unknown").slice(0, 20));
    return ok({ ok: true });
  } catch (error) {
    return fail(error);
  }
}
