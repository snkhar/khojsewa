import { assertSameOrigin, fail, ok, readJson, requireActor } from "@/lib/http";
import { approvedOptions, createSponsorship, listSponsorships } from "@/server/sponsored";
import type { AdPlacement } from "@prisma/client";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const user = await requireActor(request);
    if (!user.permissions.includes("ads.manage")) return ok({ items: [] });
    if (url.searchParams.get("options") === "1") return ok(await approvedOptions());
    const placement = url.searchParams.get("placement") as AdPlacement | null;
    return ok({ items: await listSponsorships({ placement: placement || undefined, active: url.searchParams.get("active") === "1" }) });
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    return ok({ sponsorship: await createSponsorship(await requireActor(request), await readJson(request)) }, 201);
  } catch (error) {
    return fail(error);
  }
}
