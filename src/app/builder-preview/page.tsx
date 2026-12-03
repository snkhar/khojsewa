import { redirect } from "next/navigation";
import { HomeBlocks } from "@/components/home-blocks";
import { MobileDock, SiteFooter, SiteHeader } from "@/components/chrome";
import { layoutCss } from "@/lib/builder-config";
import { cityChoices, listPropertyCategories } from "@/server/catalog";
import { builderState } from "@/server/builder";
import { getI18n } from "@/server/current-user";
import { getHomeData } from "@/server/home";
import { favoriteIds } from "@/server/properties";

export default async function BuilderPreviewPage() {
  const { user, settings, locale, t } = await getI18n();
  if (!user?.permissions.includes("settings.manage")) redirect("/login");
  const [state, home, cities, categories, saved] = await Promise.all([
    builderState(),
    getHomeData(),
    cityChoices(),
    listPropertyCategories(),
    favoriteIds(user.id),
  ]);
  const layout = state.draft || state.published;
  const staff = user.permissions.length > 0;
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: layoutCss(layout) }} />
      <p className="bg-sponsored px-4 py-2 text-center text-sm text-sponsored-ink">Unpublished preview · सार्वजनिक साइटमा अझै लागू छैन</p>
      <SiteHeader loggedIn staff={staff} header={layout.header} />
      <HomeBlocks locale={locale} t={t} settings={settings} cities={cities} categories={categories.map((category) => ({ slug: category.slug, nameEn: category.nameEn, nameNe: category.nameNe, defaultType: category.defaultType }))} savedIds={new Set(saved)} signedIn layout={layout} home={home} />
      <SiteFooter
        footer={layout.footer}
        categories={categories.map((category) => ({ slug: category.slug, nameEn: category.nameEn, nameNe: category.nameNe, defaultType: category.defaultType }))}
      />
      <MobileDock loggedIn header={layout.header} />
    </>
  );
}
