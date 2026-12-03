"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useI18n } from "@/components/providers";
import { apiSend } from "@/components/api";
import { ImageUrlField } from "@/components/image-url-field";
import type { SeoConfig } from "@/server/seo";

const field = "w-full rounded-2xl border border-line bg-bg px-3 py-2 text-sm";

export function SeoEditor({ config, pageKey }: { config: SeoConfig; pageKey?: string }) {
  const { t } = useI18n();
  const router = useRouter();
  const [draft, setDraft] = useState(config);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [pending, setPending] = useState(false);
  const page = draft.pages[pageKey || "home"] || { titleEn: "", titleNe: "", descriptionEn: "", descriptionNe: "", canonical: "", noindex: false, ogTitleEn: "", ogTitleNe: "", ogDescriptionEn: "", ogDescriptionNe: "", image: "" };

  async function send(action: string, body: Record<string, unknown>, success: string) {
    setPending(true);
    setError("");
    setNote("");
    try {
      await apiSend("/api/admin/seo", "POST", { action, ...body }, t);
      setNote(success);
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t("common.error"));
    } finally {
      setPending(false);
    }
  }

  function text(key: keyof SeoConfig) {
    return (
      <label className="grid gap-1 text-sm" key={key}>{key}
        <input className={field} value={String(draft[key] ?? "")} onChange={(event) => setDraft({ ...draft, [key]: event.target.value })} />
      </label>
    );
  }

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={pending} className="rounded-full bg-button px-4 py-2 text-sm font-semibold text-button-text" onClick={() => void send("save", { config: draft }, t("common.saved"))}>{t("common.save")}</button>
        <button type="button" disabled={pending} className="rounded-full border border-line px-4 py-2 text-sm" onClick={() => void send("publish", {}, t("admin.seoPublished"))}>{t("admin.seoPublish")}</button>
        <button type="button" disabled={pending} className="rounded-full border border-line px-4 py-2 text-sm" onClick={() => void send("restore", {}, t("admin.seoRestored"))}>{t("admin.seoRestore")}</button>
      </div>
      <p className="text-xs text-muted">{t("admin.seoDraftNote")}</p>
      <div className="grid gap-3 md:grid-cols-2">
        {(["titleEn", "titleNe", "descriptionEn", "descriptionNe", "titleSuffix", "ogTitleEn", "ogTitleNe", "ogDescriptionEn", "ogDescriptionNe"] as const).map(text)}
        <ImageUrlField label="shareImage" size="1200×630" value={draft.shareImage} onChange={(url) => setDraft({ ...draft, shareImage: url })} />
        {(["canonicalDomain", "orgName"] as const).map(text)}
        <ImageUrlField label="orgLogo" size="512×512" value={draft.orgLogo} onChange={(url) => setDraft({ ...draft, orgLogo: url })} />
        {(["orgUrl", "orgPhone", "orgEmail", "propertyTitleEn", "propertyTitleNe", "propertyDescriptionEn", "propertyDescriptionNe", "verification", "searchConsoleProperty", "altFallbackEn", "altFallbackNe"] as const).map(text)}
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {(["indexHome", "indexListings", "indexProperties", "indexCategories", "indexLocations", "indexBusinesses", "indexOffers", "noindexFilters", "noindexPrivate", "schemaOrganization", "schemaWebsite", "schemaBreadcrumb", "schemaListing"] as const).map((key) => (
          <label key={key} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={Boolean(draft[key])} onChange={(event) => setDraft({ ...draft, [key]: event.target.checked })} />{key}</label>
        ))}
      </div>
      <label className="grid gap-1 text-sm">extraDisallow
        <textarea className={field} rows={3} value={draft.extraDisallow.join("\n")} onChange={(event) => setDraft({ ...draft, extraDisallow: event.target.value.split("\n").map((line) => line.trim()).filter(Boolean) })} />
      </label>
      {pageKey && (
        <div className="grid gap-3 rounded-3xl border border-line p-4">
          <p className="font-medium">{pageKey}</p>
          <div className="rounded-2xl border border-line bg-bg p-3 text-sm">
            <p className="text-link">{page.titleEn || draft.titleEn || pageKey}</p>
            <p className="text-xs text-ok">{page.canonical || `/${pageKey === "home" ? "" : pageKey}`}</p>
            <p className="text-muted">{page.descriptionEn || draft.descriptionEn}</p>
            <p className="mt-1 text-xs text-muted">{t("admin.seoLengthHint")}</p>
          </div>
          {(["titleEn", "titleNe", "descriptionEn", "descriptionNe", "canonical", "ogTitleEn", "ogTitleNe", "ogDescriptionEn", "ogDescriptionNe"] as const).map((key) => (
            <label key={key} className="grid gap-1 text-sm">{key}
              <input className={field} value={page[key]} onChange={(event) => setDraft({ ...draft, pages: { ...draft.pages, [pageKey]: { ...page, [key]: event.target.value } } })} />
            </label>
          ))}
          <ImageUrlField label="image" size="1200×630" value={page.image} onChange={(url) => setDraft({ ...draft, pages: { ...draft.pages, [pageKey]: { ...page, image: url } } })} />
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={page.noindex} onChange={(event) => setDraft({ ...draft, pages: { ...draft.pages, [pageKey]: { ...page, noindex: event.target.checked } } })} />noindex</label>
        </div>
      )}
      {note && <p className="text-sm text-ok">{note}</p>}
      {error && <p className="text-sm text-danger">{error}</p>}
    </div>
  );
}

export function PropertySeoForm({ property }: { property: { id: string; title: string; slug: string; titleEn: string; titleNe: string; descriptionEn: string; descriptionNe: string; canonical: string; noindex: boolean } }) {
  const { t } = useI18n();
  const router = useRouter();
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  return (
    <form className="grid gap-3 rounded-3xl border border-line bg-card p-4" onSubmit={async (event) => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      setError("");
      try {
        await apiSend("/api/admin/seo", "POST", {
          action: "save-property",
          propertyId: property.id,
          titleEn: String(form.get("titleEn") || ""),
          titleNe: String(form.get("titleNe") || ""),
          descriptionEn: String(form.get("descriptionEn") || ""),
          descriptionNe: String(form.get("descriptionNe") || ""),
          canonical: String(form.get("canonical") || ""),
          noindex: form.get("noindex") === "on",
        }, t);
        setNote(t("common.saved"));
        router.refresh();
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : t("common.error"));
      }
    }}>
      <p className="font-medium">{property.title}</p>
      <p className="text-xs text-muted">/property/{property.slug}</p>
      <label className="grid gap-1 text-sm">titleEn<input name="titleEn" defaultValue={property.titleEn} className={field} /></label>
      <label className="grid gap-1 text-sm">titleNe<input name="titleNe" defaultValue={property.titleNe} className={field} /></label>
      <label className="grid gap-1 text-sm">descriptionEn<textarea name="descriptionEn" defaultValue={property.descriptionEn} className={field} /></label>
      <label className="grid gap-1 text-sm">descriptionNe<textarea name="descriptionNe" defaultValue={property.descriptionNe} className={field} /></label>
      <label className="grid gap-1 text-sm">canonical<input name="canonical" defaultValue={property.canonical} className={field} /></label>
      <label className="flex items-center gap-2 text-sm"><input name="noindex" type="checkbox" defaultChecked={property.noindex} />noindex</label>
      <div className="flex flex-wrap gap-2">
        <button className="rounded-full bg-button px-4 py-2 text-sm font-semibold text-button-text" type="submit">{t("common.save")}</button>
        <button type="button" className="rounded-full border border-line px-4 py-2 text-sm" onClick={async () => {
          await apiSend("/api/admin/seo", "POST", { action: "reset-property", propertyId: property.id }, t);
          setNote(t("admin.seoRestored"));
          router.refresh();
        }}>{t("admin.seoReset")}</button>
        <a className="rounded-full border border-line px-4 py-2 text-sm" href={`/property/${property.slug}`}>{t("common.view")}</a>
      </div>
      {note && <p className="text-sm text-ok">{note}</p>}
      {error && <p className="text-sm text-danger">{error}</p>}
    </form>
  );
}
