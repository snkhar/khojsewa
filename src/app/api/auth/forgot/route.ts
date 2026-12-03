import { assertSameOrigin, fail, ok, readJson } from "@/lib/http";
import { clientIp } from "@/lib/sanitize";
import { rateLimit } from "@/lib/rate-limit";
import { forgotSchema, parseBody } from "@/lib/validators";
import { requestPasswordReset } from "@/server/password-reset";
import { AppError } from "@/lib/errors";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    if (!(await rateLimit(`reset:${clientIp(request)}`, 8, 60 * 60 * 1000))) throw new AppError(429, "Too many attempts", "RATE_LIMITED");
    const input = parseBody(forgotSchema, await readJson(request));
    return ok(await requestPasswordReset(input.email));
  } catch (error) {
    return fail(error);
  }
}
