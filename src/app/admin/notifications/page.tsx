import { redirect } from "next/navigation";
import { getI18n } from "@/server/current-user";
import { prisma } from "@/lib/prisma";

export default async function AdminNotifications() {
  const { user, t } = await getI18n();
  if (!user) redirect("/login");
  const items = await prisma.notification.findMany({ where: { userId: user.id, dismissedAt: null }, orderBy: { createdAt: "desc" }, take: 50 });
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-3xl font-semibold">{t("admin.notifications")}</h1>{user.permissions.includes("settings.manage") && <a className="text-sm text-link" href="/admin/settings/notifications">{t("admin.notify")}</a>}</div>
      <div className="mt-4 grid gap-2">{items.map((item) => <article key={item.id} className="rounded-2xl border border-line bg-surface p-4"><p className="font-medium">{item.title}</p><p className="text-sm text-muted">{item.body}</p></article>)}</div>
    </div>
  );
}
