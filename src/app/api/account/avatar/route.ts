import { assertSameOrigin, fail, ok, requireActor } from "@/lib/http";
import { AppError } from "@/lib/errors";
import { clearUserAvatar, updateUserAvatar } from "@/server/account";

export async function DELETE(request: Request) {
  try {
    assertSameOrigin(request);
    return ok(await clearUserAvatar(await requireActor(request)));
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) throw new AppError(422, "Choose a photo", "VALIDATION");
    return ok(await updateUserAvatar(await requireActor(request), file));
  } catch (error) {
    return fail(error);
  }
}
