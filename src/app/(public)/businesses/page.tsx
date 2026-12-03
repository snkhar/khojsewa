import type { Metadata } from "next";
import { getI18n } from "@/server/current-user";
import { listBusinesses } from "@/server/businesses";
import { lowValueQuery, publicMetadata, publishedSeo } from "@/server/seo";
import { cityChoices, listBusinessCategories } from "@/server/catalog";
import { ListingFilters } from "@/components/listing-filters";
import { BusinessCard, EmptyNote, Pager } from "@/components/cards";
import { MapView } from "@/components/map-view";

export async function generateMetadata({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }): Promise<Metadata> {
  const params = await searchParams;
  const { t, locale, settings } = await getI18n();
  const seo = await publishedSeo();
  return publicMetadata({ key: "businesses", locale, fallbackTitle: t("page.businesses"), fallbackDescription: settings.metaDescription, path: "/businesses", noindex: !seo.indexBusinesses || lowValueQuery(params, seo.noindexFilters) });
}

export default async function BusinessesPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const params = await searchParams;
  const { t, locale } = await getI18n();
  const [result, categories, cities] = await Promise.all([
    listBusinesses({
      q: params.q,
      category: params.category,
      cityId: params.cityId,
      sort: params.sort,
      page: num(params.page),
      lat: num(params.lat),
      lng: num(params.lng),
      recordSearch: true,
    }),
    listBusinessCategories(),
    cityChoices(),
  ]);
  const points = result.items.filter((item) => item.latitude != null && item.longitude != null).map((item) => ({ lat: item.latitude as number, lng: item.longitude as number, label: item.name, href: `/business/${item.slug}` }));
  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <h1 className="text-3xl font-semibold">{t("page.businesses")}</h1>
      <div className="mt-4"><ListingFilters path="/businesses" cities={cities} categories={categories} values={params} showPrice={false} /></div>
      <div className="mt-4 flex gap-2 text-sm">
        <a className="rounded-full bg-chip px-3 py-1" href={`/businesses?${keep(params)}`}>{t("cta.list")}</a>
        <a className="rounded-full bg-chip px-3 py-1" href={`/businesses?${keep({ ...params, view: "map" })}`}>{t("cta.map")}</a>
      </div>
      {params.view === "map" && <div className="mt-4"><MapView points={points} /></div>}
      <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {result.items.map((item) => <BusinessCard key={item.id} item={item} locale={locale} sponsored={t("card.sponsored")} />)}
      </div>
      {!result.items.length && <div className="mt-6"><EmptyNote text={t("empty.businesses")} href="/dashboard/businesses/new" action={t("cta.addBusiness")} /></div>}
      <Pager page={result.page} pageCount={result.pageCount} path="/businesses" params={params} />
    </div>
  );
}

function num(value?: string) {
  if (!value) return undefined;
  const number = Number(value);
  return Number.isFinite(number) ? number : undefined;
}
function keep(params: Record<string, string | undefined>) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) if (value) search.set(key, value);
  return search.toString();
}
