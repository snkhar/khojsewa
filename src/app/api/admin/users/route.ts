import { fail, ok, requireActor } from "@/lib/http";
import { listRoles, listUsers } from "@/server/account";

export async function GET(request: Request) {
  try {
    const q = new URL(request.url).searchParams.get("q") || undefined;
    const actor = await requireActor(request);
    const [users, roles] = await Promise.all([listUsers(actor, q), listRoles()]);
    return ok({
      users: users.map((user) => ({ id: user.id, name: user.name, email: user.email, phone: user.phone, status: user.status, roleId: user.roleId, role: user.role.key, createdAt: user.createdAt })),
      roles: roles.map((role) => ({ id: role.id, key: role.key, nameEn: role.nameEn, nameNe: role.nameNe })),
    });
  } catch (error) {
    return fail(error);
  }
}
