import { fail, ok } from "@/lib/http";
import { expireStale } from "@/server/expire";
import { AppError } from "@/lib/errors";

export async function POST(request: Request) {
  try {
    const header = request.headers.get("authorization");
    if (!process.env.CRON_SECRET || header !== `Bearer ${process.env.CRON_SECRET}`) {
      throw new AppError(401, "Unauthorized", "UNAUTHORIZED");
    }
    return ok(await expireStale());
  } catch (error) {
    return fail(error);
  }
}
