"use client";

import { useState } from "react";
import { useI18n } from "@/components/providers";
import { apiSend } from "@/components/api";
import { CharHint, ImageSizeHint } from "@/components/field-hints";
import { formatMoney } from "@/lib/format";

const input = "w-full rounded-2xl border border-line bg-bg px-3 py-2.5";

export function VideoForm({ price, currency, categories }: { price: number; currency: string; categories: { nameEn: string; nameNe: string }[] }) {
  const { t, locale } = useI18n();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [code, setCode] = useState("");

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      const saved = await apiSend("/api/content-requests", "POST", form, t);
      setCode(saved.request.requestCode);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t("common.error"));
      setPending(false);
    }
  }

  if (code) {
    return (
      <div className="rounded-3xl border border-line bg-surface p-6">
        <p className="text-lg font-semibold">{t("video.success")}</p>
        <p className="mt-3 text-sm text-muted">{t("video.code")}</p>
        <p className="mt-1 text-2xl font-semibold tracking-wide">{code}</p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-3 rounded-3xl border border-line bg-surface p-5">
      <p className="text-sm text-muted">{t("video.priceNote", { price: formatMoney(price, currency, locale) })}</p>
      <label className="grid gap-1 text-sm">{t("form.businessName")}<input name="businessName" required minLength={2} maxLength={140} className={input} /><CharHint min={2} max={140} /></label>
      <label className="grid gap-1 text-sm">{t("form.contactName")}<input name="contactName" required minLength={2} maxLength={80} className={input} /><CharHint min={2} max={80} /></label>
      <div className="grid gap-3 md:grid-cols-2">
        <label className="grid gap-1 text-sm">{t("form.contactPhone")}<input name="phone" required minLength={7} maxLength={20} className={input} /><CharHint min={7} max={20} /></label>
        <label className="grid gap-1 text-sm">{t("form.whatsapp")}<input name="whatsapp" className={input} /></label>
      </div>
      <label className="grid gap-1 text-sm">{t("form.category")}
        <input name="category" required minLength={2} maxLength={80} list="business-categories" className={input} />
        <datalist id="business-categories">{categories.map((category) => <option key={category.nameEn} value={locale === "en" ? category.nameEn : category.nameNe} />)}</datalist>
        <CharHint min={2} max={80} />
      </label>
      <label className="grid gap-1 text-sm">{t("form.locationText")}<input name="location" required minLength={2} maxLength={160} className={input} /><CharHint min={2} max={160} /></label>
      <label className="grid gap-1 text-sm">{t("form.offer")}<textarea name="offering" required minLength={10} maxLength={4000} rows={4} className={input} /><CharHint min={10} max={4000} /></label>
      <label className="grid gap-1 text-sm">{t("form.style")}<input name="videoStyle" className={input} /></label>
      <label className="grid gap-1 text-sm">{t("form.message")}<textarea name="message" rows={3} className={input} /></label>
      <label className="grid gap-1 text-sm">{t("form.preferredTime")}<input name="preferredTime" className={input} /></label>
      <label className="grid gap-1 text-sm">{t("form.logo")} / {t("form.photos")}<input name="files" type="file" accept="image/*" multiple className={input} /><ImageSizeHint size="1200×800" /></label>
      {error && <p className="text-sm text-danger">{error}</p>}
      <button disabled={pending} className="rounded-full bg-brand px-4 py-2.5 text-on-brand" type="submit">{pending ? t("common.loading") : t("cta.requestVideo")}</button>
    </form>
  );
}
