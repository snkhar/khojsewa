import { assertSameOrigin, fail, ok, readJson, requireActor } from "@/lib/http";
import { addPropertyMedia, removePropertyMedia, setCover } from "@/server/properties";
import { assertFileCount, assertUploadRate, saveUpload } from "@/lib/uploads";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    const { id } = await context.params;
    const user = await requireActor(request);
    const form = await request.formData();
    const coverIndex = Number(form.get("coverIndex") ?? 0);
    const files = form.getAll("files").filter((item): item is File => item instanceof File);
    assertFileCount(files.length);
    await assertUploadRate(user.id);
    const saved = [];
    for (const file of files) saved.push(await saveUpload(file, true));
    const images = await addPropertyMedia(user, id, saved, Number.isFinite(coverIndex) ? coverIndex : 0);
    return ok({ images }, 201);
  } catch (error) {
    return fail(error);
  }
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    const { id } = await context.params;
    const body = (await readJson(request)) as { imageId?: string };
    if (!body.imageId) return ok({ ok: false });
    return ok(await setCover(await requireActor(request), id, body.imageId));
  } catch (error) {
    return fail(error);
  }
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    const { id } = await context.params;
    const imageId = new URL(request.url).searchParams.get("imageId") || "";
    return ok(await removePropertyMedia(await requireActor(request), id, imageId));
  } catch (error) {
    return fail(error);
  }
}
