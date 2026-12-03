import type { Metadata } from "next";
import Link from "next/link";
import { getI18n } from "@/server/current-user";
import { formatMoney } from "@/lib/format";

export async function generateMetadata(): Promise<Metadata> {
  const { t, settings } = await getI18n();
  return { title: t("page.promote", { name: settings.platformName }) };
}

export default async function PromotePage() {
  const { t, settings, locale } = await getI18n();
  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 md:grid-cols-2">
      <div>
        <h1 className="text-4xl font-semibold tracking-tight">{t("page.promote", { name: settings.platformName })}</h1>
        <p className="mt-4 text-lg text-muted">{t("promote.lead", { name: settings.platformName })}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/dashboard/businesses/new" className="rounded-full bg-brand px-4 py-2 text-sm text-on-brand">{t("cta.addBusiness")}</Link>
          <Link href="/dashboard/promotions/new" className="rounded-full border border-line bg-surface px-4 py-2 text-sm">{t("dash.newPromotion")}</Link>
        </div>
      </div>
      <div className="rounded-3xl bg-brand p-6 text-on-brand">
        <h2 className="text-3xl font-semibold">{settings.videoHeadline}</h2>
        <p className="mt-3 text-on-brand/80">{settings.videoDescription}</p>
        <p className="mt-4 text-2xl font-semibold">{formatMoney(settings.videoPrice, settings.currency, locale)}</p>
        <Link href="/request-video" className="mt-6 inline-flex rounded-full bg-surface px-4 py-2 text-sm font-medium text-ink">{t("cta.requestVideo")}</Link>
      </div>
    </div>
  );
}
