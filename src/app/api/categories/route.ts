import { assertSameOrigin, fail, ok, readJson, requireActor } from "@/lib/http";
import { listBusinessCategories, listPropertyCategories, saveCategory, setCategoryActive } from "@/server/catalog";

export async function GET(request: Request) {
  try {
    const kind = new URL(request.url).searchParams.get("kind");
    const listingType = new URL(request.url).searchParams.get("listingType");
    if (kind === "business") return ok({ categories: await listBusinessCategories() });
    return ok({ categories: await listPropertyCategories(listingType === "RENT" || listingType === "SALE" ? listingType : undefined) });
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const body = (await readJson(request)) as { kind: "property" | "business"; id?: string; nameEn: string; nameNe: string; defaultType?: "RENT" | "SALE" | null };
    return ok({ category: await saveCategory(await requireActor(request), body.kind, body) });
  } catch (error) {
    return fail(error);
  }
}

export async function PATCH(request: Request) {
  try {
    assertSameOrigin(request);
    const body = (await readJson(request)) as { kind: "property" | "business"; id: string; isActive: boolean };
    return ok({ category: await setCategoryActive(await requireActor(request), body.kind, body.id, body.isActive) });
  } catch (error) {
    return fail(error);
  }
}
