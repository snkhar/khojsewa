import { fail, ok } from "@/lib/http";
import { trackSponsored } from "@/server/sponsored";
import { rateLimit } from "@/lib/rate-limit";
import { clientIp } from "@/lib/sanitize";
import { AppError } from "@/lib/errors";

export async function POST(request: Request) {
  try {
    if (!(await rateLimit(`track:${clientIp(request)}`, 80, 60 * 1000))) throw new AppError(429, "Too many events", "RATE_LIMITED");
    const body = (await request.json()) as { type?: string; sponsoredId?: string };
    if (body.type !== "ad_impression" && body.type !== "ad_click") return ok({ ok: false });
    if (!body.sponsoredId) return ok({ ok: false });
    return ok(await trackSponsored(body.sponsoredId, body.type));
  } catch (error) {
    return fail(error);
  }
}
