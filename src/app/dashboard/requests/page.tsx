import { redirect } from "next/navigation";
import { getI18n } from "@/server/current-user";
import { prisma } from "@/lib/prisma";
import { listContentRequests } from "@/server/content-requests";
import { EmptyNote, StatusBadge } from "@/components/cards";
import { VideoPromo } from "@/components/video-promo";
import { formatDate, formatMoney, placeName } from "@/lib/format";
import { videoLabelKey } from "@/lib/video-labels";

export default async function RequestsPage() {
  const { user, t, locale, settings } = await getI18n();
  if (!user) redirect("/login");
  const [items, properties] = await Promise.all([
    listContentRequests(user, { mine: true }),
    prisma.property.findMany({
      where: { ownerId: user.id, deletedAt: null },
      orderBy: { createdAt: "desc" },
      take: 100,
      select: { id: true, title: true, areaName: true, city: { select: { name: true, nameNe: true } } },
    }),
  ]);
  const label = (kind: "promo" | "style" | "contact", value: string | null) => {
    const key = videoLabelKey(kind, value);
    return key ? t(key) : value || "";
  };
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold">{t("video.myRequests")}</h1>
        <VideoPromo
          variant="button"
          profile={{ name: user.name, email: user.email, phone: user.phone || "" }}
          priceLabel={formatMoney(settings.videoPrice, settings.currency, locale)}
          properties={properties.map((item) => ({ id: item.id, title: item.title, place: [item.areaName, placeName(locale, item.city)].filter(Boolean).join(", ") }))}
        />
      </div>
      <div className="mt-4 grid gap-3">
        {items.map((item) => (
          <article key={item.id} className="rounded-3xl p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-semibold">{item.requestCode}</h2>
              <StatusBadge status={item.status} label={t(`status.${item.status}`)} />
            </div>
            <dl className="mt-3 grid gap-1 text-sm sm:grid-cols-2">
              <div><dt className="text-muted">{t("video.kind")}</dt><dd>{label("promo", item.category) || item.businessName}</dd></div>
              <div><dt className="text-muted">{t("form.style")}</dt><dd>{label("style", item.videoStyle) || "—"}</dd></div>
              <div><dt className="text-muted">{t("video.submittedOn")}</dt><dd>{formatDate(item.createdAt, locale, settings.timezone)}</dd></div>
              <div><dt className="text-muted">{t("video.contactMethod")}</dt><dd>{label("contact", item.preferredTime) || "—"}</dd></div>
            </dl>
            <p className="mt-2 text-sm">{item.businessName}</p>
            <p className="mt-1 text-sm text-muted">{formatMoney(item.listedPrice, item.currency, locale)}</p>
            {item.scheduledAt && <p className="mt-2 text-sm">{t("video.productionDate")}: {formatDate(item.scheduledAt, locale, settings.timezone)}</p>}
            {item.publishedVideoUrl && <a className="mt-2 inline-block text-sm text-brand" href={item.publishedVideoUrl}>{t("video.teamLink")}</a>}
          </article>
        ))}
        {!items.length && <EmptyNote text={t("empty.requests")} />}
      </div>
    </div>
  );
}
