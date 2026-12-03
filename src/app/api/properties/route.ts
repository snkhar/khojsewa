import { actorFrom, assertSameOrigin, fail, ok, readJson, requireActor } from "@/lib/http";
import { createProperty, listProperties } from "@/server/properties";
import type { ListingStatus, ListingType } from "@prisma/client";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const user = await actorFrom(request);
    const mine = url.searchParams.get("mine") === "1";
    const status = url.searchParams.get("status") as ListingStatus | null;
    if ((mine || status) && !user) return ok({ items: [], page: 1, pageSize: 12, total: 0, pageCount: 1 });
    const data = await listProperties({
      q: url.searchParams.get("q") || undefined,
      listingType: (url.searchParams.get("listingType") as ListingType | null) || undefined,
      category: url.searchParams.get("category") || undefined,
      provinceId: url.searchParams.get("provinceId") || undefined,
      cityId: url.searchParams.get("cityId") || undefined,
      minPrice: numberOrUndefined(url.searchParams.get("min")),
      maxPrice: numberOrUndefined(url.searchParams.get("max")),
      bedrooms: numberOrUndefined(url.searchParams.get("beds")),
      furnished: url.searchParams.get("furnished") || undefined,
      parking: url.searchParams.get("parking") === "1",
      featured: url.searchParams.get("featured") === "1",
      sort: url.searchParams.get("sort") || undefined,
      page: numberOrUndefined(url.searchParams.get("page")),
      lat: numberOrUndefined(url.searchParams.get("lat")),
      lng: numberOrUndefined(url.searchParams.get("lng")),
      ownerId: mine ? user?.id : undefined,
      status: status && user?.permissions.includes("properties.review") ? status : undefined,
      publicOnly: mine || (status && user?.permissions.includes("properties.review")) ? false : true,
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
    const user = await requireActor(request);
    return ok({ property: await createProperty(user, await readJson(request)) }, 201);
  } catch (error) {
    return fail(error);
  }
}

function numberOrUndefined(value: string | null) {
  if (!value) return undefined;
  const number = Number(value);
  return Number.isFinite(number) ? number : undefined;
}
