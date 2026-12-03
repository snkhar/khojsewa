import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getI18n } from "@/server/current-user";
import { prisma } from "@/lib/prisma";
import { favoriteCount } from "@/server/properties";
import { inquiryUnread } from "@/server/inquiries";
import { UserDashFrame } from "@/components/user-dash-frame";
import { MobileDock } from "@/components/chrome";
import "./dashboard.css";

export const metadata = { robots: { index: false, follow: false } };

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, t, settings } = await getI18n();
  if (!user) redirect("/login");
  const [savedCount, unread, sentUnread, receivedUnread] = await Promise.all([
    favoriteCount(user.id),
    prisma.notification.count({ where: { userId: user.id, readAt: null, dismissedAt: null } }),
    inquiryUnread(user.id, "sent"),
    inquiryUnread(user.id, "received"),
  ]);
  const items = [
    { href: "/dashboard", label: t("dash.overview"), group: t("dash.group.home") },
    { href: "/dashboard/properties", label: t("dash.properties"), group: t("dash.group.properties") },
    { href: "/dashboard/properties/new", label: t("dash.newProperty"), group: t("dash.group.properties") },
    { href: "/dashboard/properties?bucket=active", label: t("dash.active"), group: t("dash.group.properties") },
    { href: "/dashboard/properties?bucket=pending", label: t("dash.pending"), group: t("dash.group.properties") },
    { href: "/dashboard/properties?bucket=expired", label: t("dash.expired"), group: t("dash.group.properties") },
    { href: "/dashboard/saved", label: t("dash.saved"), count: savedCount, group: t("dash.group.saved") },
    { href: "/dashboard/inquiries", label: t("inquiry.sentTitle"), count: sentUnread, group: t("dash.group.talk") },
    { href: "/dashboard/inquiries?box=received", label: t("inquiry.receivedTitle"), count: receivedUnread, group: t("dash.group.talk") },
    { href: "/dashboard/notifications", label: t("dash.notifications"), count: unread, group: t("dash.group.talk") },
    { href: "/dashboard/requests", label: t("dash.requests"), group: t("dash.group.talk") },
    { href: "/dashboard/businesses", label: t("dash.businesses"), group: t("dash.group.work") },
    { href: "/dashboard/promotions", label: t("dash.promotions"), group: t("dash.group.work") },
    { href: "/dashboard/settings", label: t("dash.settings"), group: t("dash.group.account") },
  ];
  return (
    <div className="ks-user">
      <Suspense fallback={null}>
        <UserDashFrame
          title={settings.platformName}
          logo={settings.layout.header.logo || null}
          homeLabel={t("dash.visitHome")}
          items={items}
          profile={{ name: user.name, email: user.email, avatarUrl: user.avatarUrl, statusLabel: t("dash.accountActive"), href: user.permissions.length > 0 ? "/admin" : "/dashboard/settings" }}
          year={new Date().getFullYear()}
        >
          {children}
        </UserDashFrame>
      </Suspense>
      <MobileDock loggedIn staff={user.permissions.length > 0} header={settings.layout.header} />
    </div>
  );
}
