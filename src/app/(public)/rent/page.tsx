import type { Metadata } from "next";
import { getI18n } from "@/server/current-user";
import { PropertyListing } from "@/components/property-listing";
import { lowValueQuery, publicMetadata, publishedSeo } from "@/server/seo";

export async function generateMetadata({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }): Promise<Metadata> {
  const params = await searchParams;
  const { t, locale, settings } = await getI18n();
  const seo = await publishedSeo();
  return publicMetadata({ key: "rent", locale, fallbackTitle: t("page.rent"), fallbackDescription: settings.metaDescription, path: "/rent", noindex: !seo.indexListings || lowValueQuery(params, seo.noindexFilters) });
}

export default async function RentPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const params = await searchParams;
  return <PropertyListing titleKey="page.rent" listingType="RENT" path="/rent" params={params} />;
}
