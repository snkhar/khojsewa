import { assertSameOrigin, fail, ok, readJson, requireActor } from "@/lib/http";
import { createRole, listPermissions, listRoles, saveRolePermissions } from "@/server/account";

export async function GET(request: Request) {
  try {
    await requireActor(request);
    const [roles, permissions] = await Promise.all([listRoles(), listPermissions()]);
    return ok({
      roles: roles.map((role) => ({
        id: role.id,
        key: role.key,
        nameEn: role.nameEn,
        nameNe: role.nameNe,
        isSystem: role.isSystem,
        permissionIds: role.permissions.map((item) => item.permissionId),
      })),
      permissions,
    });
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const body = (await readJson(request)) as { nameEn?: string; nameNe?: string; roleId?: string; permissionIds?: string[] };
    const actor = await requireActor(request);
    if (body.roleId && body.permissionIds) return ok(await saveRolePermissions(actor, body.roleId, body.permissionIds));
    return ok({ role: await createRole(actor, body.nameEn || "", body.nameNe || body.nameEn || "") }, 201);
  } catch (error) {
    return fail(error);
  }
}
