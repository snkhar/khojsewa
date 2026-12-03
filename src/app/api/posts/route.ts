import { actorFrom, assertSameOrigin, fail, ok, readJson, requireActor } from "@/lib/http";
import { createPost, listPosts } from "@/server/posts";
import type { BusinessPostType } from "@prisma/client";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const user = await actorFrom(request);
    const mine = url.searchParams.get("mine") === "1";
    const type = url.searchParams.get("type") as BusinessPostType | null;
    const data = await listPosts({
      q: url.searchParams.get("q") || undefined,
      type: type || undefined,
      cityId: url.searchParams.get("cityId") || undefined,
      page: num(url.searchParams.get("page")),
      authorId: mine ? user?.id : undefined,
      status: url.searchParams.get("status") && user?.permissions.includes("posts.review") ? url.searchParams.get("status") || undefined : undefined,
      publicOnly: mine ? false : true,
    });
    return ok(data);
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    return ok({ post: await createPost(await requireActor(request), await readJson(request)) }, 201);
  } catch (error) {
    return fail(error);
  }
}

function num(value: string | null) {
  if (!value) return undefined;
  const number = Number(value);
  return Number.isFinite(number) ? number : undefined;
}
