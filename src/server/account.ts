import { randomBytes } from "crypto";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import { accountSchema, loginSchema, parseBody, passwordSchema, registerSchema } from "@/lib/validators";
import { hashPassword, verifyPassword } from "@/lib/passwords";
import { assertUploadRate, removeUpload, saveUpload } from "@/lib/uploads";
import { signToken } from "@/lib/auth-token";
import { toSessionUser, requirePermission, requireUser } from "@/server/access";
import { audit } from "@/server/audit";
import { notify, notifyAdmins } from "@/server/notify";
import type { SessionUser } from "@/lib/types";

const userInclude = { role: { include: { permissions: { include: { permission: true } } } } };

export async function registerUser(raw: unknown, locale: string) {
  const input = parseBody(registerSchema, raw);
  const role = await prisma.role.findUnique({ where: { key: "user" } });
  if (!role) throw new AppError(500, "Roles are not configured", "SERVER");
  const exists = await prisma.user.findUnique({ where: { email: input.email } });
  if (exists) throw new AppError(409, "An account with this email already exists", "CONFLICT");
  const user = await prisma.user.create({
    data: {
      name: input.name,
      email: input.email,
      phone: input.phone,
      passwordHash: await hashPassword(input.password),
      roleId: role.id,
      locale: locale === "en" ? "en" : "ne",
      profile: { create: {} },
    },
    include: userInclude,
  });
  const session = toSessionUser(user);
  const token = await signToken({ sub: user.id, role: session.role, tv: user.tokenVersion, staff: session.permissions.length > 0 });
  await notify(user.id, { type: "account_welcome", titleKey: "notify.welcome.title", bodyKey: "notify.welcome.body", vars: { name: user.name }, link: "/dashboard" });
  await notifyAdmins({ type: "admin_registration", titleKey: "notify.adminUser.title", bodyKey: "notify.adminUser.body", vars: { name: user.name }, link: "/admin/users" });
  return { token, user: publicUser(session) };
}

export async function loginUser(raw: unknown) {
  const input = parseBody(loginSchema, raw);
  const user = await prisma.user.findUnique({ where: { email: input.email }, include: userInclude });
  if (!user || user.deletedAt || !(await verifyPassword(input.password, user.passwordHash))) {
    throw new AppError(401, "Email or password is incorrect", "UNAUTHORIZED");
  }
  if (user.status !== "ACTIVE") throw new AppError(403, "This account is suspended", "ACCOUNT_SUSPENDED");
  const session = toSessionUser(user);
  const token = await signToken({ sub: user.id, role: session.role, tv: user.tokenVersion, staff: session.permissions.length > 0 });
  return { token, user: publicUser(session) };
}

export async function loginWithGoogle(profile: { sub: string; email: string; name: string }, locale: string) {
  const email = profile.email.trim().toLowerCase();
  const role = await prisma.role.findUnique({ where: { key: "user" } });
  if (!role) throw new AppError(500, "Roles are not configured", "SERVER");
  const bySub = await prisma.user.findUnique({ where: { googleSub: profile.sub }, include: userInclude });
  const byEmail = bySub ? null : await prisma.user.findUnique({ where: { email }, include: userInclude });
  const existing = bySub || byEmail;
  if (existing?.deletedAt) throw new AppError(403, "This account is suspended", "ACCOUNT_SUSPENDED");
  if (existing && existing.status !== "ACTIVE") throw new AppError(403, "This account is suspended", "ACCOUNT_SUSPENDED");
  if (existing?.googleSub && existing.googleSub !== profile.sub) {
    throw new AppError(409, "This email is already linked to another Google account", "CONFLICT");
  }
  const user = existing
    ? await prisma.user.update({
        where: { id: existing.id },
        data: { googleSub: existing.googleSub || profile.sub },
        include: userInclude,
      })
    : await prisma.user.create({
        data: {
          name: profile.name.slice(0, 80) || "KhojSewa user",
          email,
          passwordHash: await hashPassword(randomBytes(32).toString("hex")),
          googleSub: profile.sub,
          roleId: role.id,
          locale: locale === "en" ? "en" : "ne",
          profile: { create: {} },
        },
        include: userInclude,
      });
  const session = toSessionUser(user);
  const token = await signToken({ sub: user.id, role: session.role, tv: user.tokenVersion, staff: session.permissions.length > 0 });
  if (!existing) {
    await notify(user.id, { type: "account_welcome", titleKey: "notify.welcome.title", bodyKey: "notify.welcome.body", vars: { name: user.name }, link: "/dashboard" });
    await notifyAdmins({ type: "admin_registration", titleKey: "notify.adminUser.title", bodyKey: "notify.adminUser.body", vars: { name: user.name }, link: "/admin/users" });
  }
  return { token, user: publicUser(session), created: !existing };
}

export function publicUser(user: SessionUser) {
  return { id: user.id, name: user.name, email: user.email, phone: user.phone, role: user.role, locale: user.locale, permissions: user.permissions };
}

export async function updateAccount(actor: SessionUser, raw: unknown) {
  const user = requireUser(actor);
  const input = parseBody(accountSchema, raw);
  await prisma.user.update({ where: { id: user.id }, data: { name: input.name, phone: input.phone, locale: input.locale } });
  await prisma.userProfile.upsert({
    where: { userId: user.id },
    update: { whatsapp: input.whatsapp, address: input.address, bio: input.bio, contactPreference: input.contactPreference, marketingEmail: input.marketingEmail === true },
    create: { userId: user.id, whatsapp: input.whatsapp, address: input.address, bio: input.bio, contactPreference: input.contactPreference, marketingEmail: input.marketingEmail === true },
  });
  return { ok: true };
}

export async function changePassword(actor: SessionUser, raw: unknown) {
  const user = requireUser(actor);
  const input = parseBody(passwordSchema, raw);
  const row = await prisma.user.findUnique({ where: { id: user.id } });
  if (!row || !(await verifyPassword(input.currentPassword, row.passwordHash))) {
    throw new AppError(401, "Current password is incorrect", "UNAUTHORIZED");
  }
  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: await hashPassword(input.newPassword), tokenVersion: { increment: 1 } },
  });
  await notify(user.id, { type: "account_security", titleKey: "notify.security.title", bodyKey: "notify.security.body", vars: { name: user.name }, link: "/dashboard/settings" });
  const fresh = await prisma.user.findUniqueOrThrow({ where: { id: user.id }, include: userInclude });
  const session = toSessionUser(fresh);
  const token = await signToken({ sub: fresh.id, role: session.role, tv: fresh.tokenVersion, staff: session.permissions.length > 0 });
  return { token, user: publicUser(session) };
}

export async function getAccount(actor: SessionUser) {
  const user = requireUser(actor);
  const row = await prisma.user.findUnique({ where: { id: user.id }, include: { profile: true } });
  if (!row) throw new AppError(404, "Not found", "NOT_FOUND");
  return {
    name: row.name,
    email: row.email,
    phone: row.phone,
    locale: row.locale,
    whatsapp: row.profile?.whatsapp ?? "",
    address: row.profile?.address ?? "",
    bio: row.profile?.bio ?? "",
    contactPreference: row.profile?.contactPreference ?? "",
    marketingEmail: row.profile?.marketingEmail === true,
    avatarUrl: row.avatarUrl && row.avatarUrl.startsWith("/uploads/") ? row.avatarUrl : null,
  };
}

export async function updateUserAvatar(actor: SessionUser, file: File) {
  const user = requireUser(actor);
  await assertUploadRate(user.id);
  const saved = await saveUpload(file, false);
  const current = await prisma.user.findUnique({ where: { id: user.id }, select: { avatarUrl: true } });
  await prisma.user.update({ where: { id: user.id }, data: { avatarUrl: saved.url } });
  if (current?.avatarUrl && current.avatarUrl !== saved.url) await removeUpload(current.avatarUrl);
  return { avatarUrl: saved.url };
}

export async function clearUserAvatar(actor: SessionUser) {
  const user = requireUser(actor);
  const current = await prisma.user.findUnique({ where: { id: user.id }, select: { avatarUrl: true } });
  await prisma.user.update({ where: { id: user.id }, data: { avatarUrl: null } });
  if (current?.avatarUrl) await removeUpload(current.avatarUrl);
  return { avatarUrl: null };
}

export async function listUsers(actor: SessionUser, q?: string, status?: "ACTIVE" | "SUSPENDED") {
  requirePermission(actor, "users.manage");
  return prisma.user.findMany({
    where: {
      deletedAt: null,
      ...(status ? { status } : {}),
      ...(q
        ? { OR: [{ name: { contains: q } }, { email: { contains: q } }, { phone: { contains: q } }] }
        : {}),
    },
    include: { role: true, _count: { select: { properties: { where: { deletedAt: null } } } } },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
}

export async function updateUserAdmin(actor: SessionUser, id: string, raw: { roleId?: string; status?: "ACTIVE" | "SUSPENDED" }) {
  const admin = requirePermission(actor, "users.manage");
  if (id === admin.id && raw.status === "SUSPENDED") throw new AppError(400, "You cannot suspend your own account", "VALIDATION");
  const target = await prisma.user.findFirst({ where: { id, deletedAt: null }, include: { role: true } });
  if (!target) throw new AppError(404, "Not found", "NOT_FOUND");
  if (raw.roleId && raw.roleId !== target.roleId && target.role.key === "admin") {
    const remaining = await prisma.user.count({ where: { role: { key: "admin" }, status: "ACTIVE", deletedAt: null, NOT: { id } } });
    if (!remaining) throw new AppError(400, "Keep at least one active administrator", "VALIDATION");
  }
  if (raw.status === "SUSPENDED" && target.role.key === "admin") {
    const remaining = await prisma.user.count({ where: { role: { key: "admin" }, status: "ACTIVE", deletedAt: null, NOT: { id } } });
    if (!remaining) throw new AppError(400, "Keep at least one active administrator", "VALIDATION");
  }
  const data: { roleId?: string; status?: "ACTIVE" | "SUSPENDED"; tokenVersion?: { increment: number } } = {};
  if (raw.roleId) data.roleId = raw.roleId;
  if (raw.status) data.status = raw.status;
  data.tokenVersion = { increment: 1 };
  const row = await prisma.user.update({ where: { id }, data, include: { role: true } });
  if (raw.status && raw.status !== target.status) {
    await notify(id, { type: "account_status", titleKey: "notify.accountStatus.title", bodyKey: "notify.accountStatus.body", vars: { name: target.name, status: raw.status }, link: "/dashboard" });
  }
  await audit(admin.id, "user.update", "user", id, raw);
  return row;
}

export async function listRoles() {
  return prisma.role.findMany({ include: { permissions: { include: { permission: true } } }, orderBy: { key: "asc" } });
}

export async function listPermissions() {
  return prisma.permission.findMany({ orderBy: { key: "asc" } });
}

export async function saveRolePermissions(actor: SessionUser, roleId: string, permissionIds: string[]) {
  const admin = requirePermission(actor, "roles.manage");
  const role = await prisma.role.findUnique({ where: { id: roleId } });
  if (!role) throw new AppError(404, "Not found", "NOT_FOUND");
  const permissions = await prisma.permission.findMany({ where: { id: { in: permissionIds } } });
  if (role.key === "admin") {
    const required = await prisma.permission.findMany({ where: { key: { in: ["roles.manage", "users.manage"] } } });
    for (const item of required) {
      if (!permissions.some((permission) => permission.id === item.id)) {
        throw new AppError(400, "The administrator role must keep user and role management", "VALIDATION");
      }
    }
  }
  await prisma.rolePermission.deleteMany({ where: { roleId } });
  if (permissions.length) {
    await prisma.rolePermission.createMany({ data: permissions.map((permission) => ({ roleId, permissionId: permission.id })) });
  }
  await prisma.user.updateMany({ where: { roleId }, data: { tokenVersion: { increment: 1 } } });
  await audit(admin.id, "role.permissions", "role", roleId, { permissions: permissions.map((item) => item.key) });
  return { ok: true };
}

export async function createRole(actor: SessionUser, nameEn: string, nameNe: string) {
  const admin = requirePermission(actor, "roles.manage");
  const key = nameEn.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
  if (!key) throw new AppError(422, "Role name is required", "VALIDATION");
  const row = await prisma.role.create({ data: { key, nameEn: nameEn.slice(0, 80), nameNe: nameNe.slice(0, 80), isSystem: false } });
  await audit(admin.id, "role.create", "role", row.id);
  return row;
}
