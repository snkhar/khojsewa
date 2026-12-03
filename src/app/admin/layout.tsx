import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getI18n } from "@/server/current-user";
import { adminBadges } from "@/server/analytics";
import { prisma } from "@/lib/prisma";
import { AdminShell } from "@/components/admin-shell";
import "./admin.css";

export const metadata = { robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, t } = await getI18n();
  if (!user) redirect("/login");
  if (!user.permissions.length) redirect("/");
  const badges = await adminBadges();
  const unread = await prisma.notification.count({ where: { userId: user.id, readAt: null, dismissedAt: null } });
  const can = (key: string) => user.permissions.includes(key);
  const items = [
    can("analytics.view") ? { href: "/admin", label: t("admin.dashboard"), group: t("admin.group.dash") } : null,
    can("properties.review") ? { href: "/admin/properties", label: t("admin.properties"), group: t("admin.group.properties") } : null,
    can("properties.review") ? { href: "/admin/properties?status=PENDING", label: t("admin.propertyApprovals"), group: t("admin.group.properties"), ...(badges.properties ? { count: badges.properties } : {}) } : null,
    can("properties.review") ? { href: "/admin/properties?status=APPROVED", label: t("admin.approvedProperties"), group: t("admin.group.properties") } : null,
    can("properties.review") ? { href: "/admin/properties?status=EXPIRED", label: t("status.EXPIRED"), group: t("admin.group.properties") } : null,
    can("properties.review") ? { href: "/admin/properties?status=REJECTED", label: t("status.REJECTED"), group: t("admin.group.properties") } : null,
    can("properties.review") ? { href: "/admin/properties?status=SUSPENDED", label: t("status.SUSPENDED"), group: t("admin.group.properties") } : null,
    can("properties.review") ? { href: "/admin/properties/expiration", label: t("admin.expiration"), group: t("admin.group.properties") } : null,
    can("users.manage") ? { href: "/admin/users", label: t("admin.users"), group: t("admin.group.users") } : null,
    can("users.manage") ? { href: "/admin/users?status=ACTIVE", label: t("status.ACTIVE"), group: t("admin.group.users") } : null,
    can("users.manage") ? { href: "/admin/users?status=SUSPENDED", label: t("status.SUSPENDED"), group: t("admin.group.users") } : null,
    can("reports.manage") ? { href: "/admin/reports", label: t("admin.reports"), group: t("admin.group.moderation"), ...(badges.reports ? { count: badges.reports } : {}) } : null,
    can("properties.review") || can("reports.manage") ? { href: "/admin/inquiries", label: t("admin.inquiries"), group: t("admin.group.moderation") } : null,
    can("audit.view") ? { href: "/admin/audit", label: t("admin.audit"), group: t("admin.group.moderation") } : null,
    can("categories.manage") ? { href: "/admin/categories", label: t("admin.categories"), group: t("admin.group.config") } : null,
    can("locations.manage") ? { href: "/admin/locations", label: t("admin.locations"), group: t("admin.group.config") } : null,
    can("settings.manage") ? { href: "/admin/builder", label: t("admin.builder"), group: t("admin.group.website") } : null,
    can("settings.manage") ? { href: "/admin/settings", label: t("admin.settings"), group: t("admin.group.website") } : null,
    can("settings.manage") ? { href: "/admin/settings/notifications", label: t("admin.notify"), group: t("admin.group.website") } : null,
    can("settings.manage") ? { href: "/admin/settings/seo", label: t("admin.seo"), group: t("admin.group.website") } : null,
    can("businesses.review") ? { href: "/admin/businesses", label: t("admin.businesses"), group: t("admin.group.platform") } : null,
    can("businesses.review") ? { href: "/admin/businesses?status=PENDING", label: t("admin.businessApprovals"), group: t("admin.group.platform"), ...(badges.businesses ? { count: badges.businesses } : {}) } : null,
    can("posts.review") ? { href: "/admin/promotions", label: t("admin.promotions"), group: t("admin.group.platform"), ...(badges.posts ? { count: badges.posts } : {}) } : null,
    can("ads.manage") ? { href: "/admin/ads", label: t("admin.ads"), group: t("admin.group.platform") } : null,
    can("ads.manage") ? { href: "/admin/sponsored", label: t("admin.sponsored"), group: t("admin.group.platform") } : null,
    can("content.manage") ? { href: "/admin/content-requests", label: t("admin.requests"), group: t("admin.group.platform"), ...(badges.requests ? { count: badges.requests } : {}) } : null,
    { href: "/admin/notifications", label: t("admin.notifications"), group: t("admin.group.platform") },
    can("languages.manage") ? { href: "/admin/languages", label: t("admin.languages"), group: t("admin.group.platform") } : null,
    can("roles.manage") ? { href: "/admin/roles", label: t("admin.roles"), group: t("admin.group.platform") } : null,
    can("analytics.view") ? { href: "/admin#analytics", label: t("admin.analytics"), group: t("admin.group.platform") } : null,
  ].filter((item): item is { href: string; label: string; count?: number; group: string } => Boolean(item));
  return (
    <div className="ks-admin">
      <Suspense fallback={<div className="p-6 text-sm text-muted">{t("admin.dashboard")}</div>}>
        <AdminShell items={items} name={user.name} role={user.role} avatarUrl={user.avatarUrl} unread={unread}>
          {children}
        </AdminShell>
      </Suspense>
    </div>
  );
}
