import { actorFrom, assertSameOrigin, fail, ok, readJson, requireActor } from "@/lib/http";
import { createBusiness, listBusinesses } from "@/server/businesses";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const user = await actorFrom(request);
    const mine = url.searchParams.get("mine") === "1";
    const data = await listBusinesses({
      q: url.searchParams.get("q") || undefined,
      category: url.searchParams.get("category") || undefined,
      cityId: url.searchParams.get("cityId") || undefined,
      provinceId: url.searchParams.get("provinceId") || undefined,
      sort: url.searchParams.get("sort") || undefined,
      page: num(url.searchParams.get("page")),
      lat: num(url.searchParams.get("lat")),
      lng: num(url.searchParams.get("lng")),
      featured: url.searchParams.get("featured") === "1",
      ownerId: mine ? user?.id : undefined,
      status: url.searchParams.get("status") && user?.permissions.includes("businesses.review") ? url.searchParams.get("status") || undefined : undefined,
      publicOnly: mine ? false : true,
      recordSearch: !mine,
    });
    return ok(data);
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    return ok({ business: await createBusiness(await requireActor(request), await readJson(request)) }, 201);
  } catch (error) {
    return fail(error);
  }
}

function num(value: string | null) {
  if (!value) return undefined;
  const number = Number(value);
  return Number.isFinite(number) ? number : undefined;
}
