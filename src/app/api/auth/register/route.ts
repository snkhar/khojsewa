import { assertSameOrigin, authCookie, fail, ok, readJson } from "@/lib/http";
import { registerUser } from "@/server/account";
import { clientIp } from "@/lib/sanitize";
import { rateLimit } from "@/lib/rate-limit";
import { AppError } from "@/lib/errors";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    if (!(await rateLimit(`register:${clientIp(request)}`, 8, 60 * 60 * 1000))) throw new AppError(429, "Too many attempts", "RATE_LIMITED");
    const locale = /(?:^|; )locale=en(?:;|$)/.test(request.headers.get("cookie") ?? "") ? "en" : "ne";
    const result = await registerUser(await readJson(request), locale);
    const response = ok(result, 201);
    response.headers.set("Set-Cookie", authCookie(result.token));
    return response;
  } catch (error) {
    return fail(error);
  }
}
