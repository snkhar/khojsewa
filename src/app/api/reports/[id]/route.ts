import { assertSameOrigin, fail, ok, readJson, requireActor } from "@/lib/http";
import { updateReport } from "@/server/reports";
import type { ReportStatus } from "@prisma/client";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    const { id } = await context.params;
    const body = (await readJson(request)) as { status?: ReportStatus };
    return ok({ report: await updateReport(await requireActor(request), id, body.status || "REVIEWING") });
  } catch (error) {
    return fail(error);
  }
}
