import { z } from "zod";
import { assertSameOrigin, fail, ok, readJson, requireActor } from "@/lib/http";
import { parseBody } from "@/lib/validators";
import { saveListingTerms } from "@/server/listing-term";
import { extendPropertyExpiry } from "@/server/properties";

const settingsSchema = z.object({
  action: z.literal("settings"),
  enabled: z.boolean(),
  durations: z.array(z.number().int().min(1).max(365)).min(1),
  defaultDays: z.number().int().min(1).max(365),
  maxDays: z.number().int().min(1).max(365),
  renewalApproval: z.boolean(),
  warningDays: z.array(z.number().int().min(1).max(60)).min(1),
  plans: z.array(z.object({
    days: z.number().int().min(1).max(365),
    tier: z.enum(["free", "premium"]),
    amount: z.number().min(0).max(10000000).optional(),
  })).min(1).max(12).optional(),
  price60: z.number().min(0).max(10000000).optional(),
  price90: z.number().min(0).max(10000000).optional(),
});

const extendSchema = z.object({
  action: z.literal("extend"),
  propertyId: z.string().min(1),
  expiresAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const actor = await requireActor(request);
    const body = await readJson(request);
    if (body && typeof body === "object" && "action" in body && body.action === "extend") {
      const input = parseBody(extendSchema, body);
      return ok({ property: await extendPropertyExpiry(actor, input.propertyId, input.expiresAt) });
    }
    const input = parseBody(settingsSchema, body);
    return ok({ terms: await saveListingTerms(actor, input) });
  } catch (error) {
    return fail(error);
  }
}
