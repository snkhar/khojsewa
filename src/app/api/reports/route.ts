import { assertSameOrigin, fail, ok, readJson, requireActor } from "@/lib/http";
import { createReport, listReports } from "@/server/reports";
import { rateLimit } from "@/lib/rate-limit";
import { AppError } from "@/lib/errors";

export async function GET(request: Request) {
  try {
    const status = new URL(request.url).searchParams.get("status") || undefined;
    return ok({ items: await listReports(await requireActor(request), status) });
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const user = await requireActor(request);
    if (!(await rateLimit(`report:${user.id}`, 8, 60 * 60 * 1000))) throw new AppError(429, "Too many reports", "RATE_LIMITED");
    return ok({ report: await createReport(user, await readJson(request)) }, 201);
  } catch (error) {
    return fail(error);
  }
}
