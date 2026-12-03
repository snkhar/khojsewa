import { AppError } from "@/lib/errors";
import type { SessionUser } from "@/lib/types";
import type { Permission, Role, RolePermission, User } from "@prisma/client";

type UserWithRole = User & {
  role: Role & { permissions: (RolePermission & { permission: Permission })[] };
};

export function toSessionUser(user: UserWithRole): SessionUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    phone: user.phone,
    locale: user.locale,
    avatarUrl: user.avatarUrl,
    role: user.role.key,
    roleId: user.roleId,
    permissions: user.role.permissions.map((item) => item.permission.key),
    tokenVersion: user.tokenVersion,
  };
}

export function requireUser(user: SessionUser | null): SessionUser {
  if (!user) throw new AppError(401, "Sign in required", "UNAUTHORIZED");
  return user;
}

export function requirePermission(user: SessionUser | null, key: string) {
  const actor = requireUser(user);
  if (!actor.permissions.includes(key)) {
    throw new AppError(403, "You do not have permission for this action", "FORBIDDEN");
  }
  return actor;
}

export function ownsOrStaff(user: SessionUser, ownerId: string, permission: string) {
  if (user.id === ownerId) return;
  if (!user.permissions.includes(permission)) {
    throw new AppError(403, "You cannot modify this record", "FORBIDDEN");
  }
}
