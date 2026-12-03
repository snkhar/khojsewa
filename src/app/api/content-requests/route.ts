import { actorFrom, assertSameOrigin, fail, ok, readJson, requireActor } from "@/lib/http";
import { createContentRequest, listContentRequests } from "@/server/content-requests";
import { assertFileCount, assertUploadRate, saveUpload } from "@/lib/uploads";
import { rateLimit } from "@/lib/rate-limit";
import { clientIp } from "@/lib/sanitize";
import { AppError } from "@/lib/errors";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const user = await requireActor(request);
    const mine = url.searchParams.get("mine") === "1" || !user.permissions.includes("content.manage");
    return ok({ items: await listContentRequests(user, { q: url.searchParams.get("q") || undefined, status: url.searchParams.get("status") || undefined, mine }) });
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    if (!(await rateLimit(`video:${clientIp(request)}`, 6, 60 * 60 * 1000))) throw new AppError(429, "Too many requests", "RATE_LIMITED");
    const form = await request.formData();
    const payload = {
      businessName: String(form.get("businessName") ?? ""),
      contactName: String(form.get("contactName") ?? ""),
      phone: String(form.get("phone") ?? ""),
      whatsapp: String(form.get("whatsapp") ?? ""),
      category: String(form.get("category") ?? ""),
      location: String(form.get("location") ?? ""),
      offering: String(form.get("offering") ?? ""),
      videoStyle: String(form.get("videoStyle") ?? ""),
      message: String(form.get("message") ?? ""),
      preferredTime: String(form.get("preferredTime") ?? ""),
    };
    const files = form.getAll("files").filter((item): item is File => item instanceof File);
    assertFileCount(files.length);
    const actor = await actorFrom(request);
    if (actor) await assertUploadRate(actor.id);
    const urls = [];
    for (const file of files.slice(0, 4)) urls.push((await saveUpload(file, false)).url);
    return ok({ request: await createContentRequest(actor, payload, urls) }, 201);
  } catch (error) {
    return fail(error);
  }
}

export async function PUT(request: Request) {
  try {
    assertSameOrigin(request);
    const actor = await actorFrom(request);
    return ok({ request: await createContentRequest(actor, await readJson(request)) }, 201);
  } catch (error) {
    return fail(error);
  }
}
