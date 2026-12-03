"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useI18n } from "@/components/providers";
import { apiSend } from "@/components/api";
import { CharHint, ImageSizeHint } from "@/components/field-hints";
import { LocationFields } from "@/components/location-fields";

const input = "w-full rounded-2xl border border-line bg-bg px-3 py-2.5";

export function BusinessForm({ categories, initial }: { categories: { id: string; nameEn: string; nameNe: string }[]; initial?: Record<string, unknown> & { id?: string } }) {
  const { t, locale } = useI18n();
  const router = useRouter();
  const intent = useRef<"draft" | "submit">("submit");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [location, setLocation] = useState({
    provinceId: String(initial?.provinceId ?? ""),
    districtId: String(initial?.districtId ?? ""),
    cityId: String(initial?.cityId ?? ""),
  });

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const num = (name: string) => {
      const value = String(form.get(name) ?? "");
      return value === "" ? null : Number(value);
    };
    const payload = {
      name: String(form.get("name") ?? ""),
      categoryId: String(form.get("categoryId") ?? ""),
      description: String(form.get("description") ?? ""),
      phone: String(form.get("phone") ?? ""),
      whatsapp: String(form.get("whatsapp") ?? ""),
      website: String(form.get("website") ?? ""),
      facebook: String(form.get("facebook") ?? ""),
      instagram: String(form.get("instagram") ?? ""),
      address: String(form.get("address") ?? ""),
      provinceId: location.provinceId || null,
      districtId: location.districtId || null,
      cityId: location.cityId || null,
      latitude: num("latitude"),
      longitude: num("longitude"),
      openingHours: String(form.get("openingHours") ?? ""),
      intent: intent.current,
    };
    try {
      const saved = initial?.id ? await apiSend(`/api/businesses/${initial.id}`, "PATCH", payload, t) : await apiSend("/api/businesses", "POST", payload, t);
      const id = saved.business.id as string;
      for (const kind of ["logo", "cover"] as const) {
        const file = form.get(kind);
        if (file instanceof File && file.size > 0) {
          const media = new FormData();
          media.set("kind", kind);
          media.set("file", file);
          await apiSend(`/api/businesses/${id}/media`, "POST", media, t);
        }
      }
      router.push("/dashboard/businesses?submitted=1");
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t("common.error"));
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-4 rounded-3xl border border-line bg-surface p-5">
      {initial?.status === "APPROVED" && <p className="rounded-2xl bg-chip px-4 py-3 text-sm">{t("warn.rereview")}</p>}
      {initial?.rejectionReason ? <p className="rounded-2xl bg-chip px-4 py-3 text-sm text-danger">{String(initial.rejectionReason)}</p> : null}
      <div className="grid gap-3 md:grid-cols-2">
        <label className="grid gap-1 text-sm">{t("form.businessName")}<input name="name" required minLength={2} maxLength={140} className={input} defaultValue={String(initial?.name ?? "")} /><CharHint min={2} max={140} /></label>
        <label className="grid gap-1 text-sm">{t("form.category")}
          <select name="categoryId" required className={input} defaultValue={String(initial?.categoryId ?? "")}>
            <option value="">{t("common.none")}</option>
            {categories.map((category) => <option key={category.id} value={category.id}>{locale === "en" ? category.nameEn : category.nameNe}</option>)}
          </select>
        </label>
      </div>
      <label className="grid gap-1 text-sm">{t("form.description")}<textarea name="description" required minLength={20} maxLength={8000} rows={5} className={input} defaultValue={String(initial?.description ?? "")} /><CharHint min={20} max={8000} /></label>
      <div className="grid gap-3 md:grid-cols-2">
        <label className="grid gap-1 text-sm">{t("form.contactPhone")}<input name="phone" required minLength={7} maxLength={20} className={input} defaultValue={String(initial?.phone ?? "")} /><CharHint min={7} max={20} /></label>
        <label className="grid gap-1 text-sm">{t("form.whatsapp")}<input name="whatsapp" className={input} defaultValue={String(initial?.whatsapp ?? "")} /></label>
        <label className="grid gap-1 text-sm">{t("form.website")}<input name="website" className={input} placeholder="https://" defaultValue={String(initial?.website ?? "")} /></label>
        <label className="grid gap-1 text-sm">{t("form.facebook")}<input name="facebook" className={input} placeholder="https://" defaultValue={String(initial?.facebook ?? "")} /></label>
        <label className="grid gap-1 text-sm">{t("form.instagram")}<input name="instagram" className={input} placeholder="https://" defaultValue={String(initial?.instagram ?? "")} /></label>
        <label className="grid gap-1 text-sm">{t("form.address")}<input name="address" className={input} defaultValue={String(initial?.address ?? "")} /></label>
      </div>
      <LocationFields value={location} onChange={setLocation} />
      <div className="grid gap-3 md:grid-cols-2">
        <label className="grid gap-1 text-sm">{t("form.lat")}<input name="latitude" type="number" step="any" className={input} defaultValue={initial?.latitude == null ? "" : String(initial.latitude)} /></label>
        <label className="grid gap-1 text-sm">{t("form.lng")}<input name="longitude" type="number" step="any" className={input} defaultValue={initial?.longitude == null ? "" : String(initial.longitude)} /></label>
      </div>
      <label className="grid gap-1 text-sm">{t("form.hours")}<textarea name="openingHours" rows={3} className={input} defaultValue={String(initial?.openingHours ?? "")} /></label>
      <div className="grid gap-3 md:grid-cols-2">
        <label className="grid gap-1 text-sm">{t("form.logo")}<input name="logo" type="file" accept="image/*" className={input} /><ImageSizeHint size="400×400" /></label>
        <label className="grid gap-1 text-sm">{t("form.coverImage")}<input name="cover" type="file" accept="image/*" className={input} /><ImageSizeHint size="1600×600" /></label>
      </div>
      {error && <p className="text-sm text-danger">{error}</p>}
      <div className="flex gap-2">
        <button type="submit" disabled={pending} onClick={() => { intent.current = "draft"; }} className="rounded-full border border-line px-4 py-2">{t("cta.draft")}</button>
        <button type="submit" disabled={pending} onClick={() => { intent.current = "submit"; }} className="rounded-full bg-brand px-4 py-2 text-on-brand">{pending ? t("common.loading") : t("cta.submitReview")}</button>
      </div>
    </form>
  );
}
