import { z } from "zod";
import { assertSameOrigin, fail, ok, readJson, requireActor } from "@/lib/http";
import { parseBody } from "@/lib/validators";
import { reviewDurationUnlock } from "@/server/listing-unlock";

const schema = z.object({
  id: z.string().min(1),
  action: z.enum(["approve", "reject", "amount"]),
  amount: z.number().min(0).max(10000000).optional(),
});

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const input = parseBody(schema, await readJson(request));
    return ok({ request: await reviewDurationUnlock(await requireActor(request), input) });
  } catch (error) {
    return fail(error);
  }
}
