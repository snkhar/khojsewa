import Link from "next/link";
import { redirect } from "next/navigation";
import { getI18n } from "@/server/current-user";
import { prisma } from "@/lib/prisma";
import { draftSeo, PAGE_KEYS, seoHealth, seoPageList, siteOrigin } from "@/server/seo";
import { PropertySeoForm, SeoEditor } from "@/components/seo-admin";

const tabs = ["overview", "global", "pages", "property", "schema", "sitemap", "console", "rules", "advanced"] as const;

export default async function SeoSettingsPage({ searchParams }: { searchParams: Promise<{ tab?: string; type?: string; q?: string; page?: string; key?: string; id?: string }> }) {
  const params = await searchParams;
  const { user, t } = await getI18n();
  if (!user?.permissions.includes("settings.manage")) redirect("/admin");
  const tab = tabs.includes(params.tab as typeof tabs[number]) ? params.tab || "overview" : "overview";
  const [config, health, list] = await Promise.all([draftSeo(), seoHealth(), seoPageList({ ...params, type: tab === "property" ? "property" : params.type })]);
  const origin = siteOrigin(config);
  const property = params.id ? await prisma.property.findFirst({ where: { id: params.id, deletedAt: null }, include: { seo: true } }) : null;
  const pageKey = PAGE_KEYS.includes(params.key as typeof PAGE_KEYS[number]) ? params.key : "home";
  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold">{t("admin.seo")}</h1>
          <p className="mt-1 text-sm text-muted">{t("admin.seoLead")}</p>
        </div>
      </div>
      <div className="mt-4 flex gap-2 overflow-x-auto">
        {tabs.map((item) => (
          <Link key={item} href={`/admin/settings/seo?tab=${item}`} className={`whitespace-nowrap rounded-full px-3 py-1.5 text-sm ${tab === item ? "bg-button font-semibold text-button-text" : "border border-line text-muted"}`}>{t(`admin.seoTab.${item}`)}</Link>
        ))}
      </div>
      {tab === "overview" && (
        <div className="mt-4 grid gap-3 lg:grid-cols-2">
          <article className="rounded-3xl border border-line bg-card p-4">
            <h2 className="font-semibold">{t("admin.seoHealth")}</h2>
            <div className="mt-3 grid gap-2 text-sm">
              {health.checks.map((check) => (
                <Link key={check.id} href={check.href} className="flex items-center justify-between rounded-2xl border border-line px-3 py-2">
                  <span>{t(`admin.seoCheck.${check.id}`)}</span>
                  <span className={check.level === "pass" ? "text-ok" : "text-warn"}>{t(`admin.seoLevel.${check.level}`)}</span>
                </Link>
              ))}
            </div>
          </article>
          <article className="rounded-3xl border border-line bg-card p-4">
            <h2 className="font-semibold">Google Search Console</h2>
            <p className="mt-2 text-sm text-muted">{health.verificationSaved ? t("admin.seoTagSaved") : t("admin.seoNotConnected")}</p>
            <p className="mt-2 text-sm">{t("admin.seoIndexable")}: {health.properties}</p>
            <p className="text-sm">{t("admin.seoThin")}: {health.thin}</p>
            <p className="text-sm">{t("admin.seoDuplicates")}: {health.duplicates}</p>
            <a className="mt-3 inline-block text-sm text-link" href="https://search.google.com/search-console">Search Console</a>
          </article>
          <article className="rounded-3xl border border-line bg-card p-4 text-sm">
            <p>Sitemap: <a className="text-link" href="/sitemap.xml">{origin}/sitemap.xml</a></p>
            <p className="mt-2">Robots: <a className="text-link" href="/robots.txt">{origin}/robots.txt</a></p>
          </article>
        </div>
      )}
      {(tab === "global" || tab === "schema" || tab === "rules" || tab === "advanced" || tab === "console") && (
        <div className="mt-4 rounded-3xl border border-line bg-card p-4"><SeoEditor config={config} /></div>
      )}
      {tab === "sitemap" && (
        <article className="mt-4 rounded-3xl border border-line bg-card p-4 text-sm">
          <p>{t("admin.seoSitemapLive")}</p>
          <a className="mt-2 inline-block text-link" href="/sitemap.xml">{origin}/sitemap.xml</a>
          <p className="mt-3 text-muted">{t("admin.seoSitemapRules")}</p>
        </article>
      )}
      {tab === "pages" && (
        <div className="mt-4 grid gap-4">
          <form className="flex flex-wrap gap-2" action="/admin/settings/seo">
            <input type="hidden" name="tab" value="pages" />
            <input name="q" defaultValue={params.q || ""} placeholder={t("admin.seoSearch")} className="rounded-full border border-line bg-bg px-3 py-2 text-sm" />
            <select name="type" defaultValue={params.type || "all"} className="rounded-full border border-line bg-bg px-3 py-2 text-sm">
              <option value="all">{t("notice.all")}</option>
              <option value="page">{t("admin.seoPages")}</option>
              <option value="property">{t("admin.properties")}</option>
            </select>
            <button className="rounded-full bg-button px-4 py-2 text-sm text-button-text" type="submit">{t("inquiry.search")}</button>
          </form>
          <div className="overflow-x-auto rounded-3xl border border-line">
            <table className="w-full min-w-[40rem] text-left text-sm">
              <thead className="text-muted"><tr><th className="p-3">{t("form.title")}</th><th>URL</th><th>{t("admin.seoIndex")}</th><th></th></tr></thead>
              <tbody>
                {list.items.map((item) => (
                  <tr key={`${item.type}-${item.id}`} className="border-t border-line">
                    <td className="p-3">{item.title}</td>
                    <td className="max-w-xs truncate">{item.url}</td>
                    <td>{item.noindex ? "noindex" : "index"}</td>
                    <td>{item.type === "property" ? <Link className="text-link" href={`/admin/settings/seo?tab=property&id=${item.id}`}>{t("common.edit")}</Link> : <Link className="text-link" href={`/admin/settings/seo?tab=pages&key=${item.id}`}>{t("common.edit")}</Link>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {params.key && <SeoEditor config={config} pageKey={pageKey} />}
          {list.pages > 1 && <div className="flex gap-3 text-sm"><span>{list.page} / {list.pages}</span>{list.page < list.pages && <Link className="text-link" href={`/admin/settings/seo?tab=pages&type=property&page=${list.page + 1}`}>{t("inquiry.next")}</Link>}</div>}
        </div>
      )}
      {tab === "property" && (
        <div className="mt-4 grid gap-3">
          <form className="flex gap-2" action="/admin/settings/seo">
            <input type="hidden" name="tab" value="property" />
            <input name="q" defaultValue={params.q || ""} placeholder={t("admin.seoSearch")} className="w-full rounded-full border border-line bg-bg px-3 py-2 text-sm" />
            <button className="rounded-full bg-button px-4 py-2 text-sm text-button-text" type="submit">{t("inquiry.search")}</button>
          </form>
          <div className="grid gap-2">
            {list.items.map((item) => <Link key={item.id} className="rounded-2xl border border-line px-3 py-2 text-sm" href={`/admin/settings/seo?tab=property&id=${item.id}`}>{item.title}</Link>)}
          </div>
          {property && <PropertySeoForm property={{ id: property.id, title: property.title, slug: property.slug, titleEn: property.seo?.titleEn || "", titleNe: property.seo?.titleNe || "", descriptionEn: property.seo?.descriptionEn || "", descriptionNe: property.seo?.descriptionNe || "", canonical: property.seo?.canonical || "", noindex: property.seo?.noindex || false }} />}
        </div>
      )}
    </div>
  );
}
