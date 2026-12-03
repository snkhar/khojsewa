import type { Metadata } from "next";
import { HomeBlocks } from "@/components/home-blocks";
import { getI18n } from "@/server/current-user";
import { getHomeData } from "@/server/home";
import { cityChoices, listPropertyCategories } from "@/server/catalog";
import { favoriteIds } from "@/server/properties";
import { organizationJson, publicMetadata, publishedSeo, siteOrigin, websiteJson } from "@/server/seo";

export async function generateMetadata(): Promise<Metadata> {
  const { locale, settings } = await getI18n();
  const seo = await publishedSeo();
  return publicMetadata({ key: "home", locale, fallbackTitle: settings.platformName, fallbackDescription: settings.metaDescription, path: "/", noindex: !seo.indexHome });
}

export default async function HomePage() {
  const { t, locale, settings, user } = await getI18n();
  const seo = await publishedSeo();
  const origin = siteOrigin(seo);
  const [home, cities, propertyCategories, saved] = await Promise.all([getHomeData(), cityChoices(), listPropertyCategories(), user ? favoriteIds(user.id) : Promise.resolve([])]);
  return (
    <>
    {seo.schemaWebsite && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJson(seo, origin)).replace(/</g, "\\u003c") }} />}
    {seo.schemaOrganization && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJson(seo, origin)).replace(/</g, "\\u003c") }} />}
    <HomeBlocks
      locale={locale}
      t={t}
      settings={settings}
      cities={cities}
      categories={propertyCategories.map((category) => ({ slug: category.slug, nameEn: category.nameEn, nameNe: category.nameNe, defaultType: category.defaultType }))}
      savedIds={new Set(saved)}
      signedIn={Boolean(user)}
      layout={settings.layout}
      home={home}
    />
    </>
  );
}
