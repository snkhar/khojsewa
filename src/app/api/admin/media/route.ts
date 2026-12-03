import { AppError } from "@/lib/errors";
import { assertSameOrigin, fail, ok, readJson, requireActor } from "@/lib/http";
import { assertUploadRate, saveUpload } from "@/lib/uploads";
import { deleteMedia, mediaLibrary, saveMediaMeta } from "@/server/builder";

export async function GET(request: Request) {
  try {
    const user = await requireActor(request);
    if (!user.permissions.includes("settings.manage")) throw new AppError(403, "Forbidden", "FORBIDDEN");
    return ok({ items: await mediaLibrary() });
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const user = await requireActor(request);
    if (!user.permissions.includes("settings.manage")) throw new AppError(403, "Forbidden", "FORBIDDEN");
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) throw new AppError(422, "Choose an image", "VALIDATION");
    await assertUploadRate(user.id);
    const saved = await saveUpload(file, false);
    return ok({ url: saved.url, items: await mediaLibrary() });
  } catch (error) {
    return fail(error);
  }
}

export async function PATCH(request: Request) {
  try {
    assertSameOrigin(request);
    const user = await requireActor(request);
    if (!user.permissions.includes("settings.manage")) throw new AppError(403, "Forbidden", "FORBIDDEN");
    const body = (await readJson(request)) as { url?: string; category?: string; description?: string };
    await saveMediaMeta(String(body.url || ""), String(body.category || "general"), String(body.description || ""));
    return ok({ items: await mediaLibrary() });
  } catch (error) {
    return fail(error);
  }
}

export async function DELETE(request: Request) {
  try {
    assertSameOrigin(request);
    const user = await requireActor(request);
    if (!user.permissions.includes("settings.manage")) throw new AppError(403, "Forbidden", "FORBIDDEN");
    const body = (await readJson(request)) as { url?: string; confirm?: boolean };
    await deleteMedia(String(body.url || ""), Boolean(body.confirm));
    return ok({ items: await mediaLibrary() });
  } catch (error) {
    return fail(error);
  }
}
