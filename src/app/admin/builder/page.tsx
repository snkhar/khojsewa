import { redirect } from "next/navigation";
import { BuilderShell } from "@/components/builder-shell";
import { APPEARANCE_DEFAULTS } from "@/lib/theme";
import { builderState, mediaLibrary } from "@/server/builder";
import { getI18n } from "@/server/current-user";
import { listProperties } from "@/server/properties";
import { getAllSettings } from "@/server/settings";

const textKeys = ["hero_title_en", "hero_title_ne", "hero_subtitle_en", "hero_subtitle_ne"];

export default async function BuilderPage() {
  const { user, t } = await getI18n();
  if (!user?.permissions.includes("settings.manage")) redirect("/admin");
  const [settings, state, media, rent, sale] = await Promise.all([
    getAllSettings(),
    builderState(),
    mediaLibrary(),
    listProperties({ listingType: "RENT", pageSize: 6, sort: "published" }),
    listProperties({ listingType: "SALE", pageSize: 6, sort: "published" }),
  ]);
  const initial: Record<string, string> = {};
  for (const key of [...Object.keys(APPEARANCE_DEFAULTS), ...textKeys]) initial[key] = settings[key] ?? APPEARANCE_DEFAULTS[key] ?? "";
  return (
    <div>
      <h1 className="text-3xl font-semibold">{t("admin.builder")}</h1>
      <p className="mt-2 max-w-3xl text-sm text-muted">{t("builder.intro")}</p>
      <div className="mt-6">
        <BuilderShell
          initial={initial}
          media={media}
          published={state.published}
          draft={state.draft}
          history={state.history}
          hasPrevious={state.previous}
          heroImage={settings.hero_image || "/brand/kathmandu-future.jpg"}
          favicon={settings.site_favicon || ""}
          samples={{ rent: rent.items, sale: sale.items }}
        />
      </div>
    </div>
  );
}
