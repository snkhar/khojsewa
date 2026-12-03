import Link from "next/link";
import { redirect } from "next/navigation";
import { getI18n } from "@/server/current-user";
import { listAdminInquiries } from "@/server/inquiries";
import { formatDate } from "@/lib/format";

export default async function AdminInquiriesPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; from?: string; to?: string; page?: string }> }) {
  const params = await searchParams;
  const { user, t, locale, settings } = await getI18n();
  if (!user) redirect("/login");
  if (!user.permissions.includes("properties.review") && !user.permissions.includes("reports.manage")) redirect("/admin");
  const list = await listAdminInquiries(user, params);
  const statuses = ["", "NEW", "IN_PROGRESS", "RESPONDED", "CLOSED"];
  return (
    <div>
      <h1 className="text-3xl font-semibold">{t("admin.inquiries")}</h1>
      <form className="mt-4 flex flex-wrap gap-2" action="/admin/inquiries">
        <input name="q" defaultValue={params.q || ""} placeholder={t("inquiry.search")} className="rounded-full border border-line bg-bg px-4 py-2 text-sm" />
        <select name="status" defaultValue={params.status || ""} className="rounded-full border border-line bg-bg px-3 py-2 text-sm">
          {statuses.map((status) => <option key={status || "all"} value={status}>{status ? t(`inquiry.status.${status}`) : t("inquiry.filter.all")}</option>)}
        </select>
        <input type="date" name="from" defaultValue={params.from || ""} className="rounded-full border border-line bg-bg px-3 py-2 text-sm" />
        <input type="date" name="to" defaultValue={params.to || ""} className="rounded-full border border-line bg-bg px-3 py-2 text-sm" />
        <button className="rounded-full bg-button px-4 py-2 text-sm text-button-text" type="submit">{t("inquiry.search")}</button>
      </form>
      <div className="mt-4 grid gap-2">
        {list.items.map((item) => (
          <Link key={item.id} href={`/admin/inquiries/${item.id}`} className="rounded-2xl border border-line bg-surface p-4 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-medium">{item.reference} · {item.property.title}</p>
              <span className="rounded-full bg-brand/15 px-2 py-0.5 text-xs text-brand">{t(`inquiry.status.${item.status}`)}{item.flagged ? ` · ${t("inquiry.flagged")}` : ""}</span>
            </div>
            <p className="text-muted">{item.user.name} → {item.ownerName}</p>
            <p className="text-xs text-muted">{formatDate(item.createdAt, locale, settings.timezone)} · {formatDate(item.updatedAt, locale, settings.timezone)}</p>
          </Link>
        ))}
        {!list.items.length && <p className="text-sm text-muted">{t("inquiry.emptyTitle")}</p>}
      </div>
    </div>
  );
}
