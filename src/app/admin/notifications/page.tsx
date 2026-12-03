import { NotificationInbox } from "@/components/notification-inbox";
import { getI18n } from "@/server/current-user";

export default async function AdminNotifications({ searchParams }: { searchParams: Promise<{ category?: string; page?: string; box?: string; q?: string }> }) {
  const params = await searchParams;
  const { user, t } = await getI18n();
  const extra = user?.permissions.includes("settings.manage")
    ? <a className="text-sm text-link" href="/admin/settings/notifications">{t("admin.notify")}</a>
    : null;
  return <NotificationInbox basePath="/admin/notifications" params={params} extra={extra} />;
}
