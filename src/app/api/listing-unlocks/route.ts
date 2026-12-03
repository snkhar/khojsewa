import { z } from "zod";
import { assertSameOrigin, fail, ok, readJson, requireActor } from "@/lib/http";
import { parseBody } from "@/lib/validators";
import { requestDurationUnlock } from "@/server/listing-unlock";

const schema = z.object({ days: z.number().int().min(1).max(365) });

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const input = parseBody(schema, await readJson(request));
    return ok({ request: await requestDurationUnlock(await requireActor(request), input.days) }, 201);
  } catch (error) {
    return fail(error);
  }
}
