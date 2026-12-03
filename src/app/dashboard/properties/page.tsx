import Link from "next/link";
import { redirect } from "next/navigation";
import { getI18n } from "@/server/current-user";
import { listProperties } from "@/server/properties";
import { formatPlatformDate, listingTerms, remainingDays } from "@/server/listing-term";
import { durationUnlocks } from "@/server/listing-unlock";
import { EmptyNote, StatusBadge } from "@/components/cards";
import { DeleteListingButton } from "@/components/listing-actions";
import { RenewListing } from "@/components/renew-listing";
import { formatMoney } from "@/lib/format";

const buckets = ["all", "active", "pending", "expired", "rejected"] as const;

export default async function MyProperties({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const params = await searchParams;
  const { user, t, locale } = await getI18n();
  if (!user) redirect("/login");
  const terms = await listingTerms();
  const unlocks = await durationUnlocks(user.id);
  const now = new Date();
  const bucket = buckets.includes(params.bucket as (typeof buckets)[number]) ? (params.bucket as (typeof buckets)[number]) : "active";
  const result = await listProperties({ ownerId: user.id, publicOnly: false, pageSize: 100 });
  const items = result.items.filter((item) => {
    const expires = item.expiresAt ? new Date(item.expiresAt) : null;
    const left = remainingDays(expires, now);
    const overdue = terms.enabled && left != null && left <= 0;
    if (bucket === "all") return true;
    if (bucket === "active") return item.status === "APPROVED" && !overdue;
    if (bucket === "pending") return item.status === "PENDING" || item.status === "DRAFT";
    if (bucket === "expired") return item.status === "EXPIRED" || overdue;
    return item.status === "REJECTED" || item.status === "SUSPENDED";
  });
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold">{t("dash.properties")}</h1>
        <Link href="/dashboard/properties/new" className="rounded-full bg-brand px-4 py-2 text-sm text-on-brand">{t("dash.newProperty")}</Link>
      </div>
      {params.submitted && <p className="mt-4 rounded-2xl bg-chip px-4 py-3 text-sm">{params.media ? t("submitted.media") : t("submitted.property")}</p>}
      <div className="mt-4 flex flex-wrap gap-2 text-sm">
        {buckets.map((item) => (
          <Link key={item} href={`/dashboard/properties?bucket=${item}`} className={`rounded-full px-3 py-1 ${bucket === item ? "bg-brand text-on-brand" : "bg-chip"}`}>{t(`dash.${item}`)}</Link>
        ))}
      </div>
      <div className="mt-4 grid gap-3">
        {items.length === 0 && result.total === 0 && <EmptyNote text={t("dash.noProperties")} href="/dashboard/properties/new" action={t("dash.firstProperty")} />}
        {items.length === 0 && result.total > 0 && <EmptyNote text={t("dash.emptyBucket")} href="/dashboard/properties/new" action={t("dash.newProperty")} />}
        {items.map((item) => {
          const expires = item.expiresAt ? new Date(item.expiresAt) : null;
          const left = remainingDays(expires, now);
          const expiring = item.status === "APPROVED" && left != null && left > 0 && left <= 7;
          const statusKey = item.status === "EXPIRED" ? "EXPIRED" : expiring ? "EXPIRING" : item.status;
          const statusLabel = expiring ? t("dash.expiringSoon") : t(`status.${item.status}`);
          const priceLabel = formatMoney(item.price, item.currency, locale);
          const place = [item.areaName, locale === "en" ? item.city?.name : item.city?.nameNe].filter(Boolean).join(", ");
          return (
            <article key={item.id} className="rounded-3xl p-4">
              <div className="flex gap-3">
                <div className="ks-shot h-20 w-28 shrink-0 overflow-hidden rounded-2xl bg-chip">
                  {item.coverUrl ? <img src={item.coverUrl} alt="" className="h-full w-full object-cover" /> : <span className="grid h-full place-items-center px-2 text-center text-xs text-muted">KhojSewa</span>}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-semibold">{item.title}</h2>
                    <StatusBadge status={statusKey} label={statusLabel} />
                  </div>
                  {place && <p className="mt-1 text-sm text-muted">{place}</p>}
                </div>
              </div>
              <p className="mt-1 text-sm text-muted">{priceLabel}</p>
              <dl className="mt-3 grid gap-1 text-sm sm:grid-cols-2">
                {item.approvedAt && <div><dt className="text-muted">{t("dash.published")}</dt><dd>{formatPlatformDate(new Date(item.approvedAt), locale, terms.timezone)}</dd></div>}
                {item.durationDays != null && <div><dt className="text-muted">{bucket === "expired" ? t("dash.previousDuration") : t("dash.duration")}</dt><dd>{t("form.durationDays").replace("{days}", String(item.durationDays))}</dd></div>}
                {expires && item.status !== "EXPIRED" && left != null && left > 0 && (
                  <div><dt className="text-muted">{t("dash.expires")}</dt><dd>{formatPlatformDate(expires, locale, terms.timezone)} · {t("dash.remaining").replace("{days}", String(left))}</dd></div>
                )}
                {expires && (item.status === "EXPIRED" || (left != null && left <= 0)) && (
                  <div><dt className="text-muted">{t("dash.expires")}</dt><dd>{t("dash.expiredOn").replace("{date}", formatPlatformDate(expires, locale, terms.timezone))}</dd></div>
                )}
              </dl>
              {item.rejectionReason && <p className="mt-2 text-sm text-danger">{item.rejectionReason}</p>}
              <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
                <Link className="text-brand" href={`/dashboard/properties/${item.id}/edit`}>{t("common.edit")}</Link>
                {item.status === "APPROVED" && left != null && left > 0 && <Link className="text-brand" href={`/property/${item.slug}`}>{t("common.view")}</Link>}
                {item.status === "APPROVED" && (left == null || left > 0) && (
                  <RenewListing id={item.id} title={item.title} priceLabel={priceLabel} place={place} durations={terms.durations} defaultDays={item.durationDays && terms.durations.includes(item.durationDays) ? item.durationDays : terms.defaultDays} serverNow={now.toISOString()} timeZone={terms.timezone} label={t("dash.extend")} unlocks={unlocks} />
                )}
                {(item.status === "EXPIRED" || (item.status === "APPROVED" && left != null && left <= 0)) && (
                  <RenewListing id={item.id} title={item.title} priceLabel={priceLabel} place={place} durations={terms.durations} defaultDays={terms.defaultDays} serverNow={now.toISOString()} timeZone={terms.timezone} label={t("dash.renew")} unlocks={unlocks} />
                )}
                <DeleteListingButton endpoint={`/api/properties/${item.id}`} />
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
