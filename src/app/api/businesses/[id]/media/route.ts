import { assertSameOrigin, fail, ok, requireActor } from "@/lib/http";
import { setBusinessImage } from "@/server/businesses";
import { assertUploadRate, saveUpload } from "@/lib/uploads";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    const { id } = await context.params;
    const form = await request.formData();
    const kind = form.get("kind") === "logo" ? "logo" : "cover";
    const user = await requireActor(request);
    const file = form.get("file");
    if (!(file instanceof File)) return ok({ ok: false });
    await assertUploadRate(user.id);
    const saved = await saveUpload(file, false);
    return ok(await setBusinessImage(user, id, kind, saved.url));
  } catch (error) {
    return fail(error);
  }
}
