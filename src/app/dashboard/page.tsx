import Link from "next/link";
import { redirect } from "next/navigation";
import { getI18n } from "@/server/current-user";
import { prisma } from "@/lib/prisma";
import { favoriteCount } from "@/server/properties";
import { listingTerms, pastDue } from "@/server/listing-term";
import { StatLink } from "@/components/admin-visuals";
import { EmptyNote, StatusBadge } from "@/components/cards";
import { asNumber, categoryName, formatDate, formatMoney, placeName } from "@/lib/format";
import { VideoPromo } from "@/components/video-promo";

export default async function DashboardHome() {
  const { user, t, locale, settings } = await getI18n();
  if (!user) redirect("/login");
  const terms = await listingTerms();
  const now = new Date();
  const [owned, favourites, inquiries, activity, businesses, posts, requests] = await Promise.all([
    prisma.property.findMany({
      where: { ownerId: user.id, deletedAt: null },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        title: true,
        slug: true,
        status: true,
        listingType: true,
        price: true,
        currency: true,
        areaName: true,
        bedrooms: true,
        bathrooms: true,
        size: true,
        expiresAt: true,
        createdAt: true,
        category: { select: { nameEn: true, nameNe: true } },
        city: { select: { name: true, nameNe: true } },
        images: { where: { isVideo: false }, orderBy: [{ isCover: "desc" }, { sortOrder: "asc" }], take: 1, select: { url: true } },
      },
    }),
    favoriteCount(user.id),
    prisma.propertyInquiry.count({ where: { property: { ownerId: user.id, deletedAt: null } } }),
    prisma.notification.findMany({ where: { userId: user.id, dismissedAt: null }, orderBy: { createdAt: "desc" }, take: 5 }),
    prisma.business.count({ where: { ownerId: user.id, deletedAt: null } }),
    prisma.businessPost.count({ where: { authorId: user.id, deletedAt: null } }),
    prisma.contentServiceRequest.count({ where: { userId: user.id } }),
  ]);
  const overdue = (expiresAt: Date | null) => pastDue(expiresAt, terms.enabled, now);
  const active = owned.filter((row) => row.status === "APPROVED" && !overdue(row.expiresAt)).length;
  const pending = owned.filter((row) => row.status === "PENDING" || row.status === "DRAFT").length;
  const expired = owned.filter((row) => row.status === "EXPIRED" || (row.status === "APPROVED" && overdue(row.expiresAt))).length;
  const trend = listingTrend(owned.map((row) => row.createdAt));
  const recent = owned.slice(0, 3);
  const cards = [
    { href: "/dashboard/properties?bucket=all", label: t("dash.totalMine"), value: owned.length, tone: "linear-gradient(145deg,#1d4ed8,#0ea5e9)", points: trend, delay: 0 },
    { href: "/dashboard/properties?bucket=active", label: t("dash.active"), value: active, tone: "linear-gradient(145deg,#047857,#14b8a6)", delay: 60 },
    { href: "/dashboard/properties?bucket=pending", label: t("dash.pending"), value: pending, tone: "linear-gradient(145deg,#b45309,#f59e0b)", delay: 120 },
    { href: "/dashboard/properties?bucket=expired", label: t("dash.expired"), value: expired, tone: "linear-gradient(145deg,#9f1239,#fb7185)", delay: 180 },
    { href: "/dashboard/saved", label: t("dash.saved"), value: favourites, tone: "linear-gradient(145deg,#6d28d9,#a78bfa)", delay: 240 },
    { href: "/dashboard/notifications", label: t("dash.inquiries"), value: inquiries, tone: "linear-gradient(145deg,#0f766e,#22d3ee)", delay: 300 },
  ];
  const actions = [
    { href: "/dashboard/properties/new", title: t("dash.newProperty"), text: t("dash.newSub") },
    { href: "/dashboard/properties", title: t("dash.manage"), text: t("dash.manageSub") },
    { href: "/dashboard/saved", title: t("dash.saved"), text: t("dash.savedSub") },
    { href: "/dashboard/notifications", title: t("dash.inquiries"), text: t("dash.inquirySub") },
    { href: "/dashboard/settings#photo", title: t("account.photo"), text: t("dash.profileSub") },
    { href: "/dashboard/settings", title: t("dash.settings"), text: t("dash.settingsSub") },
    { href: "/dashboard/businesses", title: t("dash.businesses"), text: String(businesses) },
    { href: "/dashboard/promotions", title: t("dash.promotions"), text: String(posts) },
    { href: "/dashboard/requests", title: t("dash.requests"), text: String(requests) },
  ];
  return (
    <div className="grid gap-5">
      <section className="ks-rise relative min-h-52 overflow-hidden rounded-3xl sm:min-h-72">
        <img src="/brand/kathmandu-future.jpg" alt="" className="absolute inset-0 h-full w-full object-cover object-[center_35%]" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#061427]/92 via-[#061427]/72 to-[#061427]/20" />
        <div className="relative flex max-w-xl flex-col justify-center p-5 sm:p-8">
          <h1 className="text-2xl font-semibold text-white sm:text-4xl">{t("dash.welcome", { name: user.name })}</h1>
          <p className="mt-2 text-sm text-white/85 sm:text-base">{t("dash.welcomeSub")}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/dashboard/properties/new" className="rounded-full bg-[#14b8a6] px-4 py-2 text-sm font-medium text-[#04221c]">{t("dash.newProperty")}</Link>
            <Link href="/dashboard/properties" className="rounded-full border border-white/40 px-4 py-2 text-sm font-medium text-white">{t("dash.viewMine")}</Link>
          </div>
        </div>
      </section>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {cards.map((card) => <StatLink key={card.href + card.label} href={card.href} label={card.label} value={card.value} tone={card.tone} points={card.points} delay={card.delay} />)}
      </div>
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(260px,0.8fr)]">
        <section>
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">{t("dash.recent")}</h2>
            <Link href="/dashboard/properties?bucket=all" className="text-sm text-brand">{t("dash.viewAll")}</Link>
          </div>
          {recent.length === 0 && <EmptyNote text={t("dash.noProperties")} href="/dashboard/properties/new" action={t("dash.firstProperty")} />}
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {recent.map((item) => {
              const late = overdue(item.expiresAt);
              const status = late && item.status === "APPROVED" ? "EXPIRED" : item.status;
              const image = item.images[0]?.url?.startsWith("/") ? item.images[0].url : "";
              const place = [item.areaName, placeName(locale, item.city)].filter(Boolean).join(", ");
              const specs = [
                item.bedrooms != null ? t("card.beds").replace("{count}", String(item.bedrooms)) : "",
                item.bathrooms != null ? t("card.baths").replace("{count}", String(item.bathrooms)) : "",
                item.size || "",
              ].filter(Boolean);
              return (
                <article key={item.id} className="overflow-hidden rounded-3xl">
                  <Link href={`/dashboard/properties/${item.id}/edit`} className="ks-shot relative block aspect-[16/10] bg-chip">
                    {image ? <img src={image} alt="" className="h-full w-full object-cover" /> : <span className="grid h-full place-items-center text-sm text-muted">{settings.platformName}</span>}
                    <span className={`absolute left-3 top-3 rounded-full px-2.5 py-1 text-xs font-semibold ${item.listingType === "SALE" ? "bg-[#f5c451] text-[#2a2108]" : "bg-[#14b8a6] text-[#04221c]"}`}>{item.listingType === "SALE" ? t("card.sale") : t("card.rent")}</span>
                  </Link>
                  <div className="grid gap-1 p-4">
                    <p className="text-xs uppercase tracking-wide text-muted">{categoryName(locale, item.category)}</p>
                    <h3 className="line-clamp-2 font-semibold"><Link href={`/dashboard/properties/${item.id}/edit`}>{item.title}</Link></h3>
                    {place && <p className="text-sm text-muted">{place}</p>}
                    <p className="font-semibold text-brand">
                      {formatMoney(asNumber(item.price), item.currency, locale)}
                      {item.listingType === "RENT" ? ` ${t("price.perMonth")}` : ""}
                    </p>
                    {specs.length > 0 && <p className="text-xs text-muted">{specs.join(" · ")}</p>}
                    <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
                      <StatusBadge status={status} label={t(`status.${status}`)} />
                      {item.expiresAt && <span className="text-xs text-muted">{formatDate(item.expiresAt, locale, terms.timezone)}</span>}
                    </div>
                    <div className="mt-2 flex gap-3 text-sm">
                      <Link className="text-brand" href={`/dashboard/properties/${item.id}/edit`}>{t("common.edit")}</Link>
                      {item.status === "APPROVED" && !late && <Link className="text-brand" href={`/property/${item.slug}`}>{t("common.view")}</Link>}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
        <div className="grid content-start gap-4">
          <VideoPromo
            profile={{ name: user.name, email: user.email, phone: user.phone || "" }}
            properties={owned.map((item) => ({ id: item.id, title: item.title, place: [item.areaName, placeName(locale, item.city)].filter(Boolean).join(", ") }))}
            priceLabel={formatMoney(settings.videoPrice, settings.currency, locale)}
          />
          <section className="ks-card rounded-3xl p-4">
            <h2 className="font-semibold">{t("dash.quick")}</h2>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {actions.map((action) => (
                <Link key={action.href + action.title} href={action.href} className="rounded-2xl border border-line bg-chip/60 p-3 transition duration-200 hover:-translate-y-0.5 hover:border-brand">
                  <p className="text-sm font-medium">{action.title}</p>
                  <p className="mt-1 text-xs text-muted">{action.text}</p>
                </Link>
              ))}
            </div>
          </section>
          <section className="ks-card rounded-3xl p-4">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="font-semibold">{t("dash.activity")}</h2>
              <Link href="/dashboard/notifications" className="text-sm text-brand">{t("dash.viewAll")}</Link>
            </div>
            {activity.length === 0 && <EmptyNote text={t("dash.caughtUp")} />}
            <div className="grid gap-2">
              {activity.map((item) => (
                <article key={item.id} className="rounded-2xl p-3">
                  <p className="text-sm font-medium">{item.title}</p>
                  <p className="text-xs text-muted">{formatDate(item.createdAt, locale, settings.timezone)}</p>
                  {item.link && <Link href={item.link} className="text-xs text-brand">{t("common.view")}</Link>}
                </article>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

function listingTrend(dates: Date[]) {
  const now = Date.now();
  const week = 7 * 86400000;
  const points = Array.from({ length: 8 }, (_, index) => {
    const end = now - (7 - index) * week;
    const start = end - week;
    return dates.filter((date) => date.getTime() >= start && date.getTime() < end).length;
  });
  return points.filter((count) => count > 0).length >= 2 ? points : undefined;
}
