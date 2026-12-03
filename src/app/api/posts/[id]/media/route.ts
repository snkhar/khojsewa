import { assertSameOrigin, fail, ok, requireActor } from "@/lib/http";
import { addPostMedia, removePostMedia } from "@/server/posts";
import { assertFileCount, assertUploadRate, saveUpload } from "@/lib/uploads";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    const { id } = await context.params;
    const form = await request.formData();
    const user = await requireActor(request);
    const files = form.getAll("files").filter((item): item is File => item instanceof File);
    assertFileCount(files.length);
    await assertUploadRate(user.id);
    const urls = [];
    for (const file of files) urls.push((await saveUpload(file, false)).url);
    return ok({ images: await addPostMedia(user, id, urls) }, 201);
  } catch (error) {
    return fail(error);
  }
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    const { id } = await context.params;
    const imageId = new URL(request.url).searchParams.get("imageId") || "";
    return ok(await removePostMedia(await requireActor(request), id, imageId));
  } catch (error) {
    return fail(error);
  }
}
