import { redirect } from "next/navigation";
import { getI18n } from "@/server/current-user";
import { listPermissions, listRoles } from "@/server/account";
import { RoleMatrix } from "@/components/admin-widgets";

export default async function RolesPage() {
  const { user, t } = await getI18n();
  if (!user?.permissions.includes("roles.manage")) redirect("/admin");
  const [roles, permissions] = await Promise.all([listRoles(), listPermissions()]);
  return (
    <div>
      <h1 className="mb-4 text-3xl font-semibold">{t("admin.roles")}</h1>
      <RoleMatrix roles={roles.map((role) => ({ id: role.id, key: role.key, nameEn: role.nameEn, permissionIds: role.permissions.map((item) => item.permissionId) }))} permissions={permissions} />
    </div>
  );
}
