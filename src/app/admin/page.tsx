import Link from "next/link";
import { redirect } from "next/navigation";
import { getI18n } from "@/server/current-user";
import { dashboardStats, insights, marketplaceCharts, recentAdminFeed, weekChange } from "@/server/analytics";
import { prisma } from "@/lib/prisma";
import { categoryName, formatDate, formatMoney, placeName } from "@/lib/format";
import { StatusBadge } from "@/components/cards";
import { UserAvatar } from "@/components/user-avatar";
import { BarChart, DonutChart, LineChart, StatLink } from "@/components/admin-visuals";
import { systemHealth } from "@/server/system-health";

const activityHref: Record<string, (id: string) => string> = {
  property: (id) => `/admin/properties/${id}`,
  user: () => "/admin/users",
  report: () => "/admin/reports",
  business: () => "/admin/businesses",
  business_post: () => "/admin/promotions",
  content_service_request: (id) => `/admin/content-requests/${id}`,
  property_category: () => "/admin/categories",
  business_category: () => "/admin/categories",
  location: () => "/admin/locations",
  platform_settings: () => "/admin/settings",
  platform_setting: () => "/admin/settings",
  role: () => "/admin/roles",
  sponsored_content: () => "/admin/sponsored",
};

export default async function AdminHome({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  const params = await searchParams;
  const range = ["7", "30", "90", "year", "all"].includes(params.range || "") ? params.range || "30" : "30";
  const { user, t, locale, settings } = await getI18n();
  if (!user?.permissions.includes("analytics.view")) redirect("/admin/notifications");
  const [stats, data, feed, charts, change, health] = await Promise.all([
    dashboardStats(user),
    insights(user),
    recentAdminFeed(user),
    marketplaceCharts(user, range),
    weekChange(user),
    systemHealth(),
  ]);
  let databaseOk = false;
  try {
    await prisma.$queryRaw`SELECT 1`;
    databaseOk = true;
  } catch {
    databaseOk = false;
  }
  const can = (key: string) => user.permissions.includes(key);
  const actions = [
    can("properties.review") ? ["/admin/properties", t("admin.properties"), t("admin.quickProperties")] : null,
    can("properties.review") ? ["/admin/properties?status=PENDING", t("admin.propertyApprovals"), t("admin.quickPending")] : null,
    can("users.manage") ? ["/admin/users", t("admin.users"), t("admin.quickUsers")] : null,
    can("reports.manage") ? ["/admin/reports", t("admin.reports"), t("admin.quickReports")] : null,
    can("categories.manage") ? ["/admin/categories", t("admin.categories"), t("admin.quickCategories")] : null,
    can("locations.manage") ? ["/admin/locations", t("admin.locations"), t("admin.quickLocations")] : null,
    can("settings.manage") ? ["/admin/builder", t("admin.builder"), t("admin.quickBuilder")] : null,
    can("settings.manage") ? ["/admin/settings", t("admin.settings"), t("admin.quickSettings")] : null,
  ].filter((item): item is [string, string, string] => Boolean(item));
  const userPoints = charts.userGrowth.map((row) => row.count);
  const propertyPoints = charts.propertyGrowth.map((row) => row.count);
  return (
    <div className="space-y-6">
      <section className="ks-rise relative overflow-hidden rounded-3xl border border-line">
        <img src="/brand/kathmandu-future.jpg" alt="" className="h-48 w-full object-cover object-[center_35%] sm:h-60 lg:h-72" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#07111f]/88 via-[#07111f]/55 to-transparent" />
        <div className="absolute inset-0 flex flex-col justify-end p-5 sm:p-7">
          <h1 className="max-w-xl text-2xl font-semibold text-white sm:text-4xl">{t("admin.welcome", { name: user.name.split(" ")[0] || user.name })}</h1>
          <p className="mt-2 max-w-xl text-sm text-white/80">{t("admin.welcomeSub")}</p>
          <Link href="/" className="mt-4 inline-flex w-fit rounded-full bg-white/15 px-4 py-2 text-sm text-white ring-1 ring-white/30">{t("admin.viewSite")}</Link>
        </div>
      </section>

      <section className="rounded-3xl border border-line bg-card p-4">
        <h2 className="font-semibold">{t("admin.healthTitle")}</h2>
        <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <p>{t("admin.healthDb")}: {health.database ? t("admin.healthOk") : t("admin.healthDown")}</p>
          <p>{t("admin.healthQueued")}: {health.queued}</p>
          <p>{t("admin.healthFailed")}: {health.failed}</p>
          <p>{t("admin.healthProcessing")}: {health.processing}</p>
        </div>
        {health.warnings.length > 0 && <ul className="mt-3 grid gap-1 text-sm text-muted">{health.warnings.map((warning) => <li key={warning}>{t(`admin.healthWarn.${warning}`)}</li>)}</ul>}
      </section>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatLink href="/admin/users" label={t("admin.totalUsers")} value={stats.users} delta={change.users} hint={change.users != null ? t("admin.vsWeek") : undefined} points={userPoints.some((point) => point > 0) ? userPoints : undefined} tone="linear-gradient(145deg,#123a63,#0e7490)" />
        <StatLink href="/admin/properties" label={t("admin.totalProperties")} value={stats.properties} delta={change.properties} hint={change.properties != null ? t("admin.vsWeek") : undefined} points={propertyPoints.some((point) => point > 0) ? propertyPoints : undefined} tone="linear-gradient(145deg,#0f3d3a,#0f766e)" delay={60} />
        <StatLink href="/admin/properties?status=PENDING" label={t("admin.pendingProperties")} value={stats.pendingProperties} hint={t("admin.pendingNow")} tone="linear-gradient(145deg,#3b2a12,#b45309)" delay={120} />
        <StatLink href="/admin/reports" label={t("admin.totalReports")} value={stats.reports} delta={change.reports} hint={change.reports != null ? t("admin.vsWeek") : undefined} tone="linear-gradient(145deg,#2a1848,#6d28d9)" delay={180} />
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
        <StatLink href="/admin/users?status=ACTIVE" label={t("admin.activeUsers")} value={stats.activeUsers} tone="linear-gradient(145deg,#064e3b,#059669)" />
        <StatLink href="/admin/users?status=SUSPENDED" label={t("admin.suspendedUsers")} value={stats.suspendedUsers} tone="linear-gradient(145deg,#4c1d24,#be123c)" />
        <StatLink href="/admin/properties?status=APPROVED" label={t("admin.approvedProperties")} value={stats.approvedProperties} tone="linear-gradient(145deg,#134e4a,#0f766e)" />
        <StatLink href="/admin/properties?status=REJECTED" label={t("admin.rejectedProperties")} value={stats.rejectedProperties} tone="linear-gradient(145deg,#4c0519,#e11d48)" />
        <StatLink href="/admin/properties?status=EXPIRED" label={t("admin.expiredProperties")} value={stats.expiredProperties} tone="linear-gradient(145deg,#451a03,#d97706)" />
        <StatLink href="/admin/properties?type=RENT" label={t("admin.rentProperties")} value={stats.rentProperties} tone="linear-gradient(145deg,#083344,#0284c7)" />
        <StatLink href="/admin/properties?type=SALE" label={t("admin.saleProperties")} value={stats.saleProperties} tone="linear-gradient(145deg,#1e1b4b,#4f46e5)" />
        <StatLink href="/admin/reports?status=OPEN" label={t("admin.unresolvedReports")} value={stats.unresolvedReports} tone="linear-gradient(145deg,#3b0764,#7e22ce)" />
      </div>

      <div className="flex flex-wrap gap-2 text-sm">
        {[["7", "7d"], ["30", "30d"], ["90", "90d"], ["year", "year"], ["all", "all"]].map(([value, label]) => (
          <Link key={value} href={value === "30" ? "/admin" : `/admin?range=${value}`} className={`rounded-full px-3 py-1 ${range === value ? "bg-brand text-on-brand" : "bg-chip"}`}>{label}</Link>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <LineChart title={t("admin.growthProperties")} rows={charts.propertyGrowth} empty={t("empty.results")} />
        <DonutChart title={t("admin.rentSale")} rows={charts.types.map((row) => ({ label: row.label === "RENT" ? t("nav.rent") : t("card.sale"), count: row.count }))} empty={t("empty.results")} />
        <DonutChart title={t("admin.statusMix")} rows={charts.statuses.map((row) => ({ label: t(`status.${row.label}`), count: row.count }))} empty={t("empty.results")} />
        <LineChart title={t("admin.growthUsers")} rows={charts.userGrowth} empty={t("empty.results")} />
        <BarChart title={t("admin.byCategory")} rows={charts.categories} empty={t("empty.results")} />
        <BarChart title={t("admin.byCity")} rows={charts.cities} empty={t("empty.results")} />
      </div>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold">{t("admin.latest")}</h2>
          <Link className="text-sm text-brand" href="/admin/properties">{t("admin.viewAll")}</Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {feed.properties.map((item) => {
            const image = item.images[0]?.url;
            const place = [item.areaName, placeName(locale, item.city)].filter(Boolean).join(", ");
            return (
              <Link key={item.id} href={`/admin/properties/${item.id}`} className="ks-card group overflow-hidden">
                <div className="relative h-40 overflow-hidden bg-chip">
                  {image ? <img src={image} alt="" className="h-full w-full object-cover transition duration-300 group-hover:scale-105" /> : <span className="grid h-full place-items-center text-sm font-semibold text-muted">KhojSewa</span>}
                  <span className="absolute left-3 top-3 rounded-full bg-[#07111f]/75 px-2 py-1 text-xs text-white">{item.listingType === "RENT" ? t("nav.rent") : t("card.sale")}</span>
                </div>
                <div className="space-y-1 p-3">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="line-clamp-2 font-semibold">{item.title}</h3>
                    <StatusBadge status={item.status} label={t(`status.${item.status}`)} />
                  </div>
                  <p className="truncate text-sm text-muted">{place || categoryName(locale, item.category)}</p>
                  <p className="text-sm text-brand">{formatMoney(Number(item.price), item.currency, locale)}{item.listingType === "RENT" ? ` ${t("price.perMonth")}` : ""}</p>
                  <p className="text-xs text-muted">{categoryName(locale, item.category)} · {formatDate(item.createdAt, locale, settings.timezone)}</p>
                </div>
              </Link>
            );
          })}
          {!feed.properties.length && <p className="text-sm text-muted">{t("empty.results")}</p>}
        </div>
      </section>

      <div className="grid gap-4 xl:grid-cols-[1.2fr_0.8fr]">
        <section className="ks-card p-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">{t("admin.timeline")}</h2>
            <Link className="text-sm text-brand" href="/admin/audit">{t("admin.viewAll")}</Link>
          </div>
          <ol className="mt-3 grid gap-3">
            {feed.activity.map((item) => {
              const href = item.entityId ? activityHref[item.entityType]?.(item.entityId) : undefined;
              const body = (
                <>
                  <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-brand" />
                  <span className="min-w-0">
                    <span className="block text-sm font-medium">{item.action}</span>
                    <span className="block text-xs text-muted">{item.actor?.name ? `${item.actor.name} · ` : ""}{item.entityType}{item.entityId ? ` · ${item.entityId}` : ""}</span>
                  </span>
                  <span className="text-xs text-muted">{formatDate(item.createdAt, locale, settings.timezone)}</span>
                </>
              );
              return href ? <li key={item.id}><Link href={href} className="flex items-start gap-3 rounded-2xl px-2 py-1 hover:bg-chip">{body}</Link></li> : <li key={item.id} className="flex items-start gap-3 px-2 py-1">{body}</li>;
            })}
            {!feed.activity.length && <li className="text-sm text-muted">{t("empty.results")}</li>}
          </ol>
        </section>
        <section className="ks-card overflow-hidden">
          <img src="/brand/kathmandu-future.jpg" alt="" className="h-28 w-full object-cover" />
          <div className="space-y-2 p-4">
            <h2 className="font-semibold">{t("admin.health")}</h2>
            <p className="text-sm">{databaseOk ? t("admin.dbOk") : t("admin.dbDown")}</p>
            <p className="text-sm text-muted">{t("admin.pendingProperties")}: {stats.pendingProperties}</p>
            <p className="text-sm text-muted">{t("admin.unresolvedReports")}: {stats.unresolvedReports}</p>
            {feed.activity[0] && <p className="text-xs text-muted">{feed.activity[0].action} · {formatDate(feed.activity[0].createdAt, locale, settings.timezone)}</p>}
          </div>
        </section>
      </div>

      <section>
        <h2 className="mb-3 text-lg font-semibold">{t("admin.quick")}</h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {actions.map(([href, label, detail]) => (
            <Link key={href} href={href} className="ks-card p-4 transition hover:-translate-y-0.5">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-chip text-sm text-brand">{label.slice(0, 1)}</span>
              <span className="mt-3 block font-medium">{label}</span>
              <span className="mt-1 block text-xs text-muted">{detail}</span>
            </Link>
          ))}
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <Feed title={t("admin.recentUsers")} empty={t("empty.results")} href="/admin/users" more={t("admin.viewAll")}>
          {feed.users.map((item) => (
            <Link key={item.id} href="/admin/users" className="flex items-center gap-3 py-2 text-sm">
              <UserAvatar name={item.name} url={item.avatarUrl} size={36} />
              <span className="min-w-0"><span className="block truncate font-medium">{item.name}</span><span className="block truncate text-muted">{item.email}</span></span>
              <span className="ml-auto text-xs text-muted">{formatDate(item.createdAt, locale, settings.timezone)}</span>
            </Link>
          ))}
        </Feed>
        <Feed title={t("admin.recentReports")} empty={t("empty.results")} href="/admin/reports" more={t("admin.viewAll")}>
          {feed.reports.map((item) => (
            <Link key={item.id} href="/admin/reports" className="flex items-center justify-between gap-3 py-2 text-sm">
              <span>{item.targetType} · {item.reason}</span>
              <StatusBadge status={item.status} label={t(`status.${item.status}`)} />
            </Link>
          ))}
        </Feed>
        <Feed title={t("admin.recentBusinesses")} empty={t("empty.results")}>
          {feed.businesses.map((item) => (
            <div key={item.id} className="flex items-center justify-between gap-3 py-2">
              <span className="font-medium">{item.name}</span>
              <StatusBadge status={item.status} label={t(`status.${item.status}`)} />
            </div>
          ))}
        </Feed>
        <Feed title={t("admin.recentRequests")} empty={t("empty.requests")}>
          {feed.requests.map((item) => (
            <Link key={item.id} href={`/admin/content-requests/${item.id}`} className="flex items-center justify-between gap-3 py-2">
              <span><span className="font-medium">{item.businessName}</span><span className="block text-xs text-muted">{item.requestCode}</span></span>
              <StatusBadge status={item.status} label={t(`status.${item.status}`)} />
            </Link>
          ))}
        </Feed>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatLink href="/admin/businesses" label={t("admin.totalBusinesses")} value={stats.businesses} tone="linear-gradient(145deg,#0f172a,#1e293b)" />
        <StatLink href="/admin/businesses?status=PENDING" label={t("admin.pendingBusinesses")} value={stats.pendingBusinesses} tone="linear-gradient(145deg,#1c1917,#57534e)" />
        <StatLink href="/admin/promotions" label={t("admin.activePromotions")} value={stats.activePromotions} tone="linear-gradient(145deg,#052e16,#166534)" />
        <StatLink href="/admin/content-requests" label={t("admin.newRequests")} value={stats.newRequests} tone="linear-gradient(145deg,#172554,#1d4ed8)" />
      </div>

      <section id="analytics" className="grid gap-4 lg:grid-cols-2">
        <Feed title={t("admin.topProperties")} empty={t("empty.results")}>
          {data.properties.map((item) => <div key={item.slug} className="flex justify-between py-2 text-sm"><Link className="text-brand" href={`/property/${item.slug}`}>{item.title}</Link><span>{item.viewCount}</span></div>)}
        </Feed>
        <Feed title={t("admin.topBusinesses")} empty={t("empty.results")}>
          {data.businesses.map((item) => <div key={item.slug} className="flex justify-between py-2 text-sm"><Link className="text-brand" href={`/business/${item.slug}`}>{item.name}</Link><span>{item.viewCount}</span></div>)}
        </Feed>
        <Feed title={t("admin.topCategories")} empty={t("empty.results")}>
          {data.categories.map((item) => <div key={item.name} className="flex justify-between py-2 text-sm"><span>{item.name}</span><span>{item.count}</span></div>)}
        </Feed>
        <Feed title={t("admin.adPerformance")} empty={t("empty.results")}>
          {data.ads.map((item) => <div key={item.id} className="py-2 text-sm">{item.placement} · {t("admin.impressions")} {item.impressions} · {t("admin.clicks")} {item.clicks}</div>)}
        </Feed>
      </section>
    </div>
  );
}

function Feed({ title, empty, href, more, children }: { title: string; empty: string; href?: string; more?: string; children: React.ReactNode }) {
  const list = Array.isArray(children) ? children : [children];
  const visible = list.filter(Boolean);
  return (
    <section className="ks-card p-4">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">{title}</h2>
        {href && more ? <Link className="text-sm text-brand" href={href}>{more}</Link> : null}
      </div>
      <div className="mt-2 divide-y divide-line">{visible.length ? children : <p className="py-3 text-sm text-muted">{empty}</p>}</div>
    </section>
  );
}
