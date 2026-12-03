import { NotificationInbox } from "@/components/notification-inbox";

export default async function NotificationsPage({ searchParams }: { searchParams: Promise<{ category?: string; page?: string; box?: string; q?: string }> }) {
  const params = await searchParams;
  return <NotificationInbox basePath="/dashboard/notifications" params={params} />;
}
