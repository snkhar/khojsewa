import { assertSameOrigin, authCookie, fail, ok, readCookie, readJson } from "@/lib/http";
import { chooseLocale } from "@/lib/locale-choice";
import { registerUser } from "@/server/account";
import { clientIp } from "@/lib/sanitize";
import { rateLimit } from "@/lib/rate-limit";
import { AppError } from "@/lib/errors";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    if (!(await rateLimit(`register:${clientIp(request)}`, 8, 60 * 60 * 1000))) throw new AppError(429, "Too many attempts", "RATE_LIMITED");
    const locale = chooseLocale(readCookie(request.headers.get("cookie"), "locale"), request.headers.get("x-khojsewa-locale"));
    const result = await registerUser(await readJson(request), locale);
    const response = ok(result, 201);
    response.headers.set("Set-Cookie", authCookie(result.token));
    return response;
  } catch (error) {
    return fail(error);
  }
}
