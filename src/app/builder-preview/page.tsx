import { redirect } from "next/navigation";
import { BuilderPreviewStage } from "@/components/builder-preview-stage";
import { cityChoices, listPropertyCategories } from "@/server/catalog";
import { builderState } from "@/server/builder";
import { getI18n } from "@/server/current-user";
import { getHomeData } from "@/server/home";
import { favoriteIds } from "@/server/properties";

export default async function BuilderPreviewPage({ searchParams }: { searchParams: Promise<{ embed?: string }> }) {
  const { user, settings, locale } = await getI18n();
  if (!user?.permissions.includes("settings.manage")) redirect("/login");
  const [state, home, cities, categories, saved, query] = await Promise.all([
    builderState(),
    getHomeData(),
    cityChoices(),
    listPropertyCategories(),
    favoriteIds(user.id),
    searchParams,
  ]);
  const listed = categories.map((category) => ({ slug: category.slug, nameEn: category.nameEn, nameNe: category.nameNe, defaultType: category.defaultType }));
  return (
    <BuilderPreviewStage
      initial={state.draft || state.published}
      embed={query.embed === "1"}
      locale={locale}
      settings={settings}
      cities={cities}
      categories={listed}
      home={home}
      savedIds={saved}
      signedIn
      staff={user.permissions.length > 0}
      loggedIn
    />
  );
}
