import type { Metadata } from "next";
import Link from "next/link";
import { getI18n } from "@/server/current-user";
import { listPosts } from "@/server/posts";
import { lowValueQuery, publicMetadata, publishedSeo } from "@/server/seo";
import { cityChoices } from "@/server/catalog";
import { ListingFilters } from "@/components/listing-filters";
import { EmptyNote, Pager, PostCard } from "@/components/cards";
import type { BusinessPostType } from "@prisma/client";

export async function generateMetadata({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }): Promise<Metadata> {
  const params = await searchParams;
  const { t, locale, settings } = await getI18n();
  const seo = await publishedSeo();
  return publicMetadata({ key: "offers", locale, fallbackTitle: t("page.offers"), fallbackDescription: settings.metaDescription, path: "/offers", noindex: !seo.indexOffers || lowValueQuery(params, seo.noindexFilters) || Boolean(params.type) });
}

const types: BusinessPostType[] = ["NEW_OPENING", "SPECIAL_OFFER", "DISCOUNT", "RELOCATION", "PRODUCT_LAUNCH", "EVENT", "SEASONAL_OFFER", "NEWS"];

export default async function OffersPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const params = await searchParams;
  const { t, locale } = await getI18n();
  const type = types.includes(params.type as BusinessPostType) ? (params.type as BusinessPostType) : undefined;
  const result = await listPosts({ q: params.q, type, cityId: params.cityId, page: params.page ? Number(params.page) : undefined });
  const cities = await cityChoices();
  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <h1 className="text-3xl font-semibold">{t("page.offers")}</h1>
      <div className="mt-4 flex flex-wrap gap-2">
        <Link className="rounded-full bg-chip px-3 py-1 text-sm" href="/offers">{t("common.all")}</Link>
        {types.map((item) => <Link key={item} className={`rounded-full px-3 py-1 text-sm ${params.type === item ? "bg-brand text-on-brand" : "bg-chip"}`} href={`/offers?type=${item}`}>{t(`type.${item}`)}</Link>)}
      </div>
      <div className="mt-4"><ListingFilters path="/offers" cities={cities} categories={[]} values={params} showPrice={false} /></div>
      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-3">
        {result.items.map((item) => <PostCard key={item.id} item={item} locale={locale} sponsored={t("card.sponsored")} typeLabel={t(`type.${item.type}`)} />)}
      </div>
      {!result.items.length && <div className="mt-6"><EmptyNote text={t("empty.offers")} /></div>}
      <Pager page={result.page} pageCount={result.pageCount} path="/offers" params={params} />
    </div>
  );
}
