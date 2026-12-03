import Link from "next/link";
import { redirect } from "next/navigation";
import { getI18n } from "@/server/current-user";
import { listProperties } from "@/server/properties";
import { listUsers } from "@/server/account";
import { listReports } from "@/server/reports";
import { formatMoney } from "@/lib/format";
import { StatusBadge } from "@/components/cards";

export default async function AdminSearch({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const query = (q || "").trim();
  const { user, t, locale } = await getI18n();
  if (!user) redirect("/login");
  const can = (key: string) => user.permissions.includes(key);
  const properties = query && can("properties.review") ? await listProperties({ publicOnly: false, q: query, pageSize: 8 }) : null;
  const users = query && can("users.manage") ? (await listUsers(user, query)).slice(0, 8) : null;
  const reports = query && can("reports.manage")
    ? (await listReports(user)).filter((item) => [item.reason, item.details, item.reporter.name, item.reporter.email, item.id].some((value) => value?.toLowerCase().includes(query.toLowerCase()))).slice(0, 8)
    : null;
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold">{t("common.search")}</h1>
      {!query && <p className="text-sm text-muted">{t("admin.searchPh")}</p>}
      {properties && (
        <section className="ks-card p-4">
          <h2 className="font-semibold">{t("admin.properties")}</h2>
          <div className="mt-2 divide-y divide-line">
            {properties.items.map((item) => (
              <Link key={item.id} href={`/admin/properties/${item.id}`} className="flex items-center justify-between gap-3 py-2 text-sm">
                <span className="min-w-0"><span className="block truncate font-medium">{item.title}</span><span className="text-muted">{formatMoney(item.price, item.currency, locale)}</span></span>
                <StatusBadge status={item.status} label={t(`status.${item.status}`)} />
              </Link>
            ))}
            {!properties.items.length && <p className="py-3 text-sm text-muted">{t("empty.results")}</p>}
          </div>
        </section>
      )}
      {users && (
        <section className="ks-card p-4">
          <h2 className="font-semibold">{t("admin.users")}</h2>
          <div className="mt-2 divide-y divide-line">
            {users.map((item) => (
              <Link key={item.id} href="/admin/users" className="block py-2 text-sm"><span className="font-medium">{item.name}</span><span className="block text-muted">{item.email}</span></Link>
            ))}
            {!users.length && <p className="py-3 text-sm text-muted">{t("empty.results")}</p>}
          </div>
        </section>
      )}
      {reports && (
        <section className="ks-card p-4">
          <h2 className="font-semibold">{t("admin.reports")}</h2>
          <div className="mt-2 divide-y divide-line">
            {reports.map((item) => (
              <Link key={item.id} href="/admin/reports" className="flex items-center justify-between gap-3 py-2 text-sm">
                <span>{item.reason}</span>
                <StatusBadge status={item.status} label={t(`status.${item.status}`)} />
              </Link>
            ))}
            {!reports.length && <p className="py-3 text-sm text-muted">{t("empty.results")}</p>}
          </div>
        </section>
      )}
    </div>
  );
}
