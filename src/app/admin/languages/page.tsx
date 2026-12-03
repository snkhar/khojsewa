import { redirect } from "next/navigation";
import { getI18n } from "@/server/current-user";
import { dictionaries } from "@/i18n/dictionaries";
import { prisma } from "@/lib/prisma";
import { LanguageEditor } from "@/components/admin-widgets";
import { getAllSettings } from "@/server/settings";

export default async function LanguagesPage({ searchParams }: { searchParams: Promise<{ locale?: string }> }) {
  const params = await searchParams;
  const { user, t } = await getI18n();
  if (!user?.permissions.includes("languages.manage")) redirect("/admin");
  const settings = await getAllSettings();
  const enabled = (settings.enabled_locales || "ne,en").split(",");
  const locale = params.locale && enabled.includes(params.locale) ? params.locale : "ne";
  const rows = await prisma.translation.findMany({ where: { locale } });
  const base = locale === "en" ? dictionaries.en : dictionaries.ne;
  return (
    <div>
      <h1 className="text-3xl font-semibold">{t("admin.languages")}</h1>
      <p className="mt-2 text-sm text-muted">{t("nav.language")}: {enabled.join(", ")} · {settings.default_locale}</p>
      <div className="mt-3 flex gap-2">{enabled.map((item) => <a key={item} className="rounded-full bg-chip px-3 py-1 text-sm" href={`/admin/languages?locale=${item}`}>{item}</a>)}</div>
      <div className="mt-4"><LanguageEditor locale={locale} keys={Object.keys(dictionaries.en)} overrides={Object.fromEntries(rows.map((row) => [row.key, row.value]))} base={base} /></div>
    </div>
  );
}
