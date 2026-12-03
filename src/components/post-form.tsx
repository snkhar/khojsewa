"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useI18n } from "@/components/providers";
import { CharHint, ImageSizeHint } from "@/components/field-hints";
import { apiSend } from "@/components/api";

const input = "w-full rounded-2xl border border-line bg-bg px-3 py-2.5";
const types = ["NEW_OPENING", "SPECIAL_OFFER", "DISCOUNT", "RELOCATION", "PRODUCT_LAUNCH", "EVENT", "SEASONAL_OFFER", "NEWS"];

export function PostForm({ businesses }: { businesses: { id: string; name: string }[] }) {
  const { t } = useI18n();
  const router = useRouter();
  const intent = useRef<"draft" | "submit">("submit");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError("");
    const payload = {
      businessId: String(form.get("businessId") ?? ""),
      type: String(form.get("type") ?? "SPECIAL_OFFER"),
      title: String(form.get("title") ?? ""),
      description: String(form.get("description") ?? ""),
      startDate: String(form.get("startDate") ?? "") || null,
      endDate: String(form.get("endDate") ?? "") || null,
      contactPhone: String(form.get("contactPhone") ?? ""),
      ctaLabel: String(form.get("ctaLabel") ?? ""),
      ctaUrl: String(form.get("ctaUrl") ?? ""),
      intent: intent.current,
    };
    try {
      const saved = await apiSend("/api/posts", "POST", payload, t);
      const files = form.getAll("files").filter((file): file is File => file instanceof File && file.size > 0);
      if (files.length) {
        const media = new FormData();
        files.forEach((file) => media.append("files", file));
        await apiSend(`/api/posts/${saved.post.id}/media`, "POST", media, t);
      }
      router.push("/dashboard/promotions?submitted=1");
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t("common.error"));
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-4 rounded-3xl border border-line bg-surface p-5">
      {businesses.length === 0 && <p className="text-sm text-muted">{t("empty.businesses")}</p>}
      <label className="grid gap-1 text-sm">{t("form.business")}
        <select name="businessId" required className={input}>
          <option value="">{t("common.none")}</option>
          {businesses.map((business) => <option key={business.id} value={business.id}>{business.name}</option>)}
        </select>
      </label>
      <label className="grid gap-1 text-sm">{t("form.contentType")}
        <select name="type" className={input}>{types.map((type) => <option key={type} value={type}>{t(`type.${type}`)}</option>)}</select>
      </label>
      <label className="grid gap-1 text-sm">{t("form.title")}<input name="title" required minLength={5} maxLength={160} className={input} /><CharHint min={5} max={160} /></label>
      <label className="grid gap-1 text-sm">{t("form.description")}<textarea name="description" required minLength={10} maxLength={8000} rows={5} className={input} /><CharHint min={10} max={8000} /></label>
      <div className="grid gap-3 md:grid-cols-2">
        <label className="grid gap-1 text-sm">{t("form.start")}<input name="startDate" type="date" className={input} /></label>
        <label className="grid gap-1 text-sm">{t("form.end")}<input name="endDate" type="date" className={input} /></label>
        <label className="grid gap-1 text-sm">{t("form.postContact")}<input name="contactPhone" className={input} /></label>
        <label className="grid gap-1 text-sm">{t("form.ctaLabel")}<input name="ctaLabel" className={input} /></label>
        <label className="grid gap-1 text-sm md:col-span-2">{t("form.ctaUrl")}<input name="ctaUrl" className={input} placeholder="https://" /></label>
      </div>
      <label className="grid gap-1 text-sm">{t("form.photos")}<input name="files" type="file" accept="image/*" multiple className={input} /><ImageSizeHint size="1200×800" /></label>
      {error && <p className="text-sm text-danger">{error}</p>}
      <div className="flex gap-2">
        <button type="submit" disabled={pending || businesses.length === 0} onClick={() => { intent.current = "draft"; }} className="rounded-full border border-line px-4 py-2">{t("cta.draft")}</button>
        <button type="submit" disabled={pending || businesses.length === 0} onClick={() => { intent.current = "submit"; }} className="rounded-full bg-brand px-4 py-2 text-on-brand">{pending ? t("common.loading") : t("cta.submitReview")}</button>
      </div>
    </form>
  );
}
