import { assertSameOrigin, fail, ok, readJson, requireActor } from "@/lib/http";
import { cityChoices, deleteLocation, listLocations, saveLocation } from "@/server/catalog";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    if (url.searchParams.get("cities") === "1") return ok({ cities: await cityChoices() });
    const parentId = url.searchParams.get("parentId");
    return ok({ locations: await listLocations(parentId || null) });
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
