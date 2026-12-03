import { assertSameOrigin, fail, ok, readJson, requireActor } from "@/lib/http";
import { cityChoices, deleteLocation, listLocations, saveLocation, setListedLocations } from "@/server/catalog";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    if (url.searchParams.get("cities") === "1") return ok({ cities: await cityChoices() });
    const parentId = url.searchParams.get("parentId");
    const keep = (url.searchParams.get("keep") || "").split(",").map((id) => id.trim()).filter(Boolean).slice(0, 6);
    return ok({ locations: await listLocations(parentId || null, keep) });
  } catch (error) {
    return fail(error);
  }
}

export async function PATCH(request: Request) {
  try {
    assertSameOrigin(request);
    const body = (await readJson(request)) as { ids?: unknown };
    const ids = Array.isArray(body.ids) ? body.ids.filter((id): id is string => typeof id === "string") : [];
    return ok({ ids: await setListedLocations(await requireActor(request), ids) });
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const body = (await readJson(request)) as { name: string; nameNe: string; type: string; parentId?: string; latitude?: number; longitude?: number };
    return ok({ location: await saveLocation(await requireActor(request), body) }, 201);
  } catch (error) {
    return fail(error);
  }
}

export async function DELETE(request: Request) {
  try {
    assertSameOrigin(request);
    const id = new URL(request.url).searchParams.get("id") || "";
    return ok(await deleteLocation(await requireActor(request), id));
  } catch (error) {
    return fail(error);
  }
}
