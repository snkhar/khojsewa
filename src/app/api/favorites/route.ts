import { assertSameOrigin, fail, ok, readJson, requireActor } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { listFavorites, toggleFavorite } from "@/server/properties";
import { AppError } from "@/lib/errors";

export async function GET(request: Request) {
  try {
    const page = Number(new URL(request.url).searchParams.get("page") || "1");
    return ok(await listFavorites(await requireActor(request), Number.isFinite(page) ? page : 1));
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const user = await requireActor(request);
    if (!(await rateLimit(`favorite:${user.id}`, 60, 60 * 1000))) throw new AppError(429, "Too many attempts", "RATE_LIMITED");
    const body = (await readJson(request)) as { propertyId?: string };
    return ok(await toggleFavorite(user, body.propertyId || ""));
  } catch (error) {
    return fail(error);
  }
}
