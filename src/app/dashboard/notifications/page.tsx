import Link from "next/link";
import { redirect } from "next/navigation";
import { getI18n } from "@/server/current-user";
import { prisma } from "@/lib/prisma";
import { notificationWhere } from "@/server/notices";
import { formatDate } from "@/lib/format";
import { MarkRead } from "./mark-read";
import { DismissNotice } from "./dismiss";

const categories = ["", "account", "property", "inquiry", "message", "video", "system"] as const;

export default async function NotificationsPage({ searchParams }: { searchParams: Promise<{ category?: string; page?: string }> }) {
  const params = await searchParams;
  const { user, t, locale, settings } = await getI18n();
  if (!user) redirect("/login");
  const category = categories.includes(params.category as typeof categories[number]) ? params.category || "" : "";
  const page = Math.max(1, Number(params.page) || 1);
  const take = 20;
  const where = notificationWhere(user.id, category);
  const [items, total] = await Promise.all([
    prisma.notification.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * take, take }),
    prisma.notification.count({ where }),
  ]);
  const pages = Math.max(1, Math.ceil(total / take));
  const href = (next: Record<string, string | undefined>) => {
    const search = new URLSearchParams();
    const value = { category, page: String(page), ...next };
    if (value.category) search.set("category", value.category);
    if (value.page && value.page !== "1") search.set("page", value.page);
    const text = search.toString();
    return text ? `/dashboard/notifications?${text}` : "/dashboard/notifications";
  };
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">{t("dash.notifications")}</h1>
        <MarkRead />
      </div>
      <div className="mt-4 flex gap-2 overflow-x-auto">
        {categories.map((item) => (
          <Link key={item || "all"} href={href({ category: item, page: undefined })} className={`whitespace-nowrap rounded-full px-3 py-1.5 text-sm ${category === item ? "bg-button font-semibold text-button-text" : "border border-line text-muted"}`}>{t(item ? `notice.${item}` : "notice.all")}</Link>
        ))}
      </div>
      <div className="mt-4 grid gap-2">
        {items.map((item) => (
          <article key={item.id} className={`rounded-2xl border border-line p-4 ${item.readAt ? "bg-surface" : "bg-chip"}`}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <p className="font-medium">{item.title}</p>
              <span className="flex gap-3">{!item.readAt && <MarkRead id={item.id} />}<DismissNotice id={item.id} /></span>
            </div>
            <p className="text-sm text-muted">{item.body}</p>
            <p className="mt-1 text-xs text-muted">{formatDate(item.createdAt, locale, settings.timezone)}</p>
            {item.link && <Link className="text-sm text-link" href={item.link}>{t("common.view")}</Link>}
          </article>
        ))}
        {!items.length && <p className="rounded-3xl border border-line bg-card p-8 text-center text-sm text-muted">{t("notice.empty")}</p>}
      </div>
      {pages > 1 && (
        <div className="mt-4 flex gap-3 text-sm">
          {page > 1 && <Link className="text-link" href={href({ page: String(page - 1) })}>{t("inquiry.prev")}</Link>}
          <span className="text-muted">{page} / {pages}</span>
          {page < pages && <Link className="text-link" href={href({ page: String(page + 1) })}>{t("inquiry.next")}</Link>}
        </div>
      )}
    </div>
  );
}
