import Link from "next/link";
import { redirect } from "next/navigation";
import { getI18n } from "@/server/current-user";
import { listRoles, listUsers } from "@/server/account";
import { UserControls } from "@/components/admin-widgets";
import { StatusBadge } from "@/components/cards";
import { UserAvatar } from "@/components/user-avatar";
import { formatDate } from "@/lib/format";

export default async function UsersPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string }> }) {
  const { q, status: rawStatus } = await searchParams;
  const status = rawStatus === "ACTIVE" || rawStatus === "SUSPENDED" ? rawStatus : undefined;
  const { user, t, locale, settings } = await getI18n();
  if (!user?.permissions.includes("users.manage")) redirect("/admin");
  const [users, roles] = await Promise.all([listUsers(user, q, status), listRoles()]);
  return (
    <div>
      <h1 className="text-3xl font-semibold">{t("admin.users")}</h1>
      <form className="mt-4 flex flex-wrap gap-2">
        <input name="q" defaultValue={q} placeholder={t("admin.searchUsers")} className="rounded-2xl border border-line bg-surface px-3 py-2" />
        {status && <input type="hidden" name="status" value={status} />}
        <button className="rounded-full bg-brand px-4 py-2 text-sm text-on-brand" type="submit">{t("common.search")}</button>
      </form>
      <div className="mt-3 flex flex-wrap gap-2 text-sm">
        <Link className={`rounded-full px-3 py-1 ${!status ? "bg-brand text-on-brand" : "bg-chip"}`} href="/admin/users">{t("common.all")}</Link>
        <Link className={`rounded-full px-3 py-1 ${status === "ACTIVE" ? "bg-brand text-on-brand" : "bg-chip"}`} href="/admin/users?status=ACTIVE">{t("status.ACTIVE")}</Link>
        <Link className={`rounded-full px-3 py-1 ${status === "SUSPENDED" ? "bg-brand text-on-brand" : "bg-chip"}`} href="/admin/users?status=SUSPENDED">{t("status.SUSPENDED")}</Link>
      </div>
      <div className="mt-4 grid gap-3">
        {users.map((item) => (
          <article key={item.id} className="rounded-3xl border border-line bg-surface p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <UserAvatar name={item.name} url={item.avatarUrl} size={44} />
                <div className="min-w-0">
                  <p className="truncate font-semibold">{item.name}</p>
                  <p className="truncate text-sm text-muted">{item.email}{item.phone ? ` · ${item.phone}` : ""}</p>
                </div>
              </div>
              <StatusBadge status={item.status} label={t(`status.${item.status}`)} />
            </div>
            <p className="mt-2 text-sm">{locale === "en" ? item.role.nameEn : item.role.nameNe} · {t("admin.listings")} {item._count.properties} · {formatDate(item.createdAt, locale, settings.timezone)}</p>
            <div className="mt-3"><UserControls user={{ id: item.id, roleId: item.roleId, status: item.status }} roles={roles} /></div>
          </article>
        ))}
        {!users.length && <p className="text-sm text-muted">{t("empty.results")}</p>}
      </div>
    </div>
  );
}
