import Link from "next/link";
import { redirect } from "next/navigation";
import { getI18n } from "@/server/current-user";
import { listContentRequests } from "@/server/content-requests";
import { StatusBadge } from "@/components/cards";
import { BulkCheck, BulkScope } from "@/components/bulk-actions";

export default async function AdminRequests({ searchParams }: { searchParams: Promise<{ q?: string; status?: string }> }) {
  const params = await searchParams;
  const { user, t } = await getI18n();
  if (!user?.permissions.includes("content.manage")) redirect("/admin");
  const items = await listContentRequests(user, { q: params.q, status: params.status, mine: false });
  return (
    <div>
      <h1 className="text-3xl font-semibold">{t("admin.requests")}</h1>
      <form className="mt-4 flex gap-2">
        <input name="q" defaultValue={params.q} placeholder={t("admin.searchUsers")} className="rounded-2xl border border-line bg-surface px-3 py-2" />
        <button className="rounded-full bg-brand px-4 py-2 text-sm text-on-brand" type="submit">{t("common.search")}</button>
      </form>
      <BulkScope
        kind="content"
        ids={items.map((item) => item.id)}
        actions={["NEW", "CONTACT_PENDING", "CONTACTED", "DISCUSSION", "CONFIRMED", "PRODUCTION", "VIDEO_READY", "PUBLISHED", "COMPLETED", "CANCELLED"].map((status) => ({ id: status, label: t(`status.${status}`) }))}
      >
      <div className="mt-4 grid gap-3">
        {items.map((item) => (
          <article key={item.id} className="flex items-start gap-3 rounded-3xl border border-line bg-surface p-4">
            <BulkCheck id={item.id} />
            <Link href={`/admin/content-requests/${item.id}`} className="min-w-0 flex-1">
              <div className="flex items-center justify-between"><span className="font-semibold">{item.businessName}</span><StatusBadge status={item.status} label={t(`status.${item.status}`)} /></div>
              <p className="text-sm text-muted">{item.requestCode} · {item.phone}</p>
            </Link>
          </article>
        ))}
      </div>
      </BulkScope>
    </div>
  );
}
