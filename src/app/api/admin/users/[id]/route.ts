import { assertSameOrigin, fail, ok, readJson, requireActor } from "@/lib/http";
import { updateUserAdmin } from "@/server/account";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    const { id } = await context.params;
    const body = (await readJson(request)) as { roleId?: string; status?: "ACTIVE" | "SUSPENDED" };
    const user = await updateUserAdmin(await requireActor(request), id, body);
    return ok({ id: user.id, status: user.status, roleId: user.roleId });
  } catch (error) {
    return fail(error);
  }
}
