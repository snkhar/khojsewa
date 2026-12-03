import type { ReactNode } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getI18n } from "@/server/current-user";
import { prisma } from "@/lib/prisma";
import { notificationWhere } from "@/server/notices";
import { presentNotice } from "@/server/notice-text";
import { formatDate } from "@/lib/format";
import { Pager } from "@/components/cards";
import { DismissNotice, MarkSeen, NoticeTools } from "@/components/notice-tools";

const categories = ["", "account", "property", "inquiry", "message", "video", "system"] as const;
const boxes = ["all", "unread", "read"] as const;

export async function NotificationInbox({ basePath, params, extra }: { basePath: string; params: { category?: string; page?: string; box?: string; q?: string }; extra?: ReactNode }) {
  const { user, t, locale, settings } = await getI18n();
  if (!user) redirect("/login");
  const category = categories.includes(params.category as typeof categories[number]) ? params.category || "" : "";
  const box = boxes.includes(params.box as typeof boxes[number]) ? params.box || "all" : "all";
  const q = (params.q || "").trim().slice(0, 80);
  const page = Math.max(1, Number(params.page) || 1);
  const take = 20;
  const where = notificationWhere(user.id, category, box, q);
  const [rows, total] = await Promise.all([
    prisma.notification.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * take, take }),
    prisma.notification.count({ where }),
  ]);
  const pages = Math.max(1, Math.ceil(total / take));
  const unreadIds = rows.filter((row) => !row.readAt).map((row) => row.id);
  const href = (next: Record<string, string | undefined>) => {
    const search = new URLSearchParams();
    const value = { category, box, q, page: String(page), ...next };
    if (value.category) search.set("category", value.category);
    if (value.box && value.box !== "all") search.set("box", value.box);
    if (value.q) search.set("q", value.q);
    if (value.page && value.page !== "1") search.set("page", value.page);
    const text = search.toString();
    return text ? `${basePath}?${text}` : basePath;
  };
  const groups = groupRows(rows);
  return (
    <div>
      <MarkSeen ids={unreadIds} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">{t("dash.notifications")}</h1>
          <p className="text-sm text-muted">{t("notice.count", { count: total })}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">{extra}<NoticeTools /></div>
      </div>
      <form action={basePath} className="mt-4 flex flex-wrap gap-2">
        {category && <input type="hidden" name="category" value={category} />}
        {box !== "all" && <input type="hidden" name="box" value={box} />}
        <input name="q" defaultValue={q} placeholder={t("notice.search")} className="w-full rounded-full border border-line bg-bg px-4 py-2 text-sm sm:w-72" />
        <button className="rounded-full bg-button px-4 py-2 text-sm text-button-text" type="submit">{t("common.search")}</button>
      </form>
      <div className="mt-4 flex gap-2 overflow-x-auto">
        {boxes.map((item) => (
          <Link key={item} href={href({ box: item, page: undefined })} className={`whitespace-nowrap rounded-full px-3 py-1.5 text-sm ${box === item ? "bg-button font-semibold text-button-text" : "border border-line text-muted"}`}>{t(item === "all" ? "notice.all" : `notice.${item}`)}</Link>
        ))}
      </div>
      <div className="mt-3 flex gap-2 overflow-x-auto">
        {categories.map((item) => (
          <Link key={item || "all"} href={href({ category: item, page: undefined })} className={`whitespace-nowrap rounded-full px-3 py-1.5 text-sm ${category === item ? "bg-button font-semibold text-button-text" : "border border-line text-muted"}`}>{t(item ? `notice.${item}` : "notice.all")}</Link>
        ))}
      </div>
      <div className="mt-4 grid gap-4">
        {groups.map((group) => (
          <section key={group.key}>
            <h2 className="text-sm font-medium text-muted">{t(`notice.${group.key}`)}</h2>
            <div className="mt-2 grid gap-2">
              {group.rows.map((item) => {
                const copy = presentNotice(item, locale);
                const seen = Boolean(item.readAt) || unreadIds.includes(item.id);
                return (
                  <article key={item.id} className={`rounded-2xl border border-line p-4 ${seen ? "bg-surface" : "bg-chip"}`}>
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <p className={seen ? "font-medium" : "font-semibold"}>{copy.title}</p>
                      <span className="flex items-center gap-3">
                        <span className={`rounded-full px-2 py-0.5 text-xs ${seen ? "bg-chip text-muted" : "bg-brand/15 text-brand"}`}>{seen ? t("notice.read") : t("notice.unread")}</span>
                        <DismissNotice id={item.id} />
                      </span>
                    </div>
                    <p className="text-sm text-muted">{copy.body}</p>
                    <p className="mt-1 text-xs text-muted">{formatDate(item.createdAt, locale, settings.timezone)}</p>
                    {item.link && <Link className="text-sm text-link" href={item.link}>{t("common.view")}</Link>}
                  </article>
                );
              })}
            </div>
          </section>
        ))}
        {!rows.length && <p className="rounded-3xl border border-line bg-card p-8 text-center text-sm text-muted">{t("notice.empty")}</p>}
      </div>
      <Pager page={page} pageCount={pages} path={basePath} params={{ category, box: box === "all" ? undefined : box, q }} />
    </div>
  );
}

function groupRows<T extends { createdAt: Date }>(rows: T[]) {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const yesterday = new Date(start);
  yesterday.setDate(yesterday.getDate() - 1);
  const groups: { key: "today" | "yesterday" | "earlier"; rows: T[] }[] = [];
  for (const row of rows) {
    const key = row.createdAt >= start ? "today" : row.createdAt >= yesterday ? "yesterday" : "earlier";
    const last = groups[groups.length - 1];
    if (last?.key === key) last.rows.push(row);
    else groups.push({ key, rows: [row] });
  }
  return groups;
}
