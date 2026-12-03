import { assertSameOrigin, authCookie, fail, ok, readJson } from "@/lib/http";
import { loginUser } from "@/server/account";
import { clientIp } from "@/lib/sanitize";
import { rateLimit } from "@/lib/rate-limit";
import { AppError } from "@/lib/errors";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    if (!(await rateLimit(`login:${clientIp(request)}`, 10, 15 * 60 * 1000))) throw new AppError(429, "Too many attempts", "RATE_LIMITED");
    const result = await loginUser(await readJson(request));
    const response = ok(result);
    response.headers.set("Set-Cookie", authCookie(result.token));
    return response;
  } catch (error) {
    return fail(error);
  }
}
