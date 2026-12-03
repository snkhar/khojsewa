import { assertSameOrigin, fail, ok, readJson } from "@/lib/http";
import { clientIp } from "@/lib/sanitize";
import { rateLimit } from "@/lib/rate-limit";
import { parseBody, resetSchema } from "@/lib/validators";
import { resetPassword } from "@/server/password-reset";
import { AppError } from "@/lib/errors";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    if (!(await rateLimit(`reset-use:${clientIp(request)}`, 10, 60 * 60 * 1000))) throw new AppError(429, "Too many attempts", "RATE_LIMITED");
    const input = parseBody(resetSchema, await readJson(request));
    return ok(await resetPassword(input.token, input.password));
  } catch (error) {
    return fail(error);
  }
}
