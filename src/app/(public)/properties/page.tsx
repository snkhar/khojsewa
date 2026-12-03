import type { Metadata } from "next";
import { getI18n } from "@/server/current-user";
import { PropertyListing } from "@/components/property-listing";
import { lowValueQuery, publicMetadata, publishedSeo } from "@/server/seo";

export async function generateMetadata({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }): Promise<Metadata> {
  const params = await searchParams;
  const { t, locale, settings } = await getI18n();
  const seo = await publishedSeo();
  const landing = Boolean(params.category || params.cityId);
  return publicMetadata({ key: "properties", locale, fallbackTitle: t("page.properties"), fallbackDescription: settings.metaDescription, path: "/properties", noindex: !seo.indexListings || lowValueQuery(params, seo.noindexFilters) || (!landing && Object.keys(params).length > 0) });
}

export default async function PropertiesPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const params = await searchParams;
  return <PropertyListing titleKey="page.properties" path="/properties" params={params} />;
}
