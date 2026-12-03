"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useI18n } from "@/components/providers";
import { apiSend } from "@/components/api";
import { LocationFields } from "@/components/location-fields";

type Category = { id: string; nameEn: string; nameNe: string };
type Image = { id: string; url: string; isCover: boolean; isVideo: boolean };

const input = "w-full rounded-2xl border border-line bg-bg px-3 py-2.5";

export function PropertyForm({
  categories,
  initial,
  mode,
  durations,
  defaultDays,
  serverNow,
  timeZone,
}: {
  categories: Category[];
  mode: "create" | "edit";
  durations: number[];
  defaultDays: number;
  serverNow: string;
  timeZone: string;
  initial?: Record<string, unknown> & { id?: string; images?: Image[]; status?: string };
}) {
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
  const [images, setImages] = useState<Image[]>(initial?.images ?? []);
  const starting = durations.includes(Number(initial?.durationDays)) ? Number(initial?.durationDays) : defaultDays;
  const [duration, setDuration] = useState(starting);
  const expiresLabel = new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "ne-NP", { timeZone, dateStyle: "medium" }).format(
    new Date(new Date(serverNow).getTime() + duration * 86_400_000),
  );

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
      title: String(form.get("title") ?? ""),
      categoryId: String(form.get("categoryId") ?? ""),
      listingType: String(form.get("listingType") ?? "RENT"),
      description: String(form.get("description") ?? ""),
      price: Number(form.get("price") ?? 0),
      negotiable: form.get("negotiable") === "on",
      ...location,
      provinceId: location.provinceId || null,
      districtId: location.districtId || null,
      cityId: location.cityId || null,
      areaName: String(form.get("areaName") ?? ""),
      address: String(form.get("address") ?? ""),
      latitude: num("latitude"),
      longitude: num("longitude"),
      bedrooms: num("bedrooms"),
      bathrooms: num("bathrooms"),
      kitchens: num("kitchens"),
      floorNumber: num("floorNumber"),
      totalFloors: num("totalFloors"),
      parking: form.get("parking") === "on",
      furnished: String(form.get("furnished") ?? "NOT_APPLICABLE"),
      size: String(form.get("size") ?? ""),
      availableFrom: String(form.get("availableFrom") ?? "") || null,
      ownerName: String(form.get("ownerName") ?? ""),
      contactPhone: String(form.get("contactPhone") ?? ""),
      whatsapp: String(form.get("whatsapp") ?? ""),
      contactPreference: String(form.get("contactPreference") ?? ""),
      durationDays: duration,
      ...(mode === "edit" ? {
        titleEn: String(form.get("titleEn") ?? ""),
        titleNe: String(form.get("titleNe") ?? ""),
        descriptionEn: String(form.get("descriptionEn") ?? ""),
        descriptionNe: String(form.get("descriptionNe") ?? ""),
      } : {}),
      intent: intent.current,
    };
    try {
      const saved = mode === "create"
        ? await apiSend("/api/properties", "POST", payload, t)
        : await apiSend(`/api/properties/${initial?.id}`, "PATCH", payload, t);
      const id = saved.property.id as string;
      const files = form.getAll("files").filter((file): file is File => file instanceof File && file.size > 0);
      if (files.length) {
        const media = new FormData();
        files.forEach((file) => media.append("files", file));
        try {
          await apiSend(`/api/properties/${id}/media`, "POST", media, t);
        } catch {
          router.push("/dashboard/properties?submitted=1&media=failed");
          return;
        }
      }
      router.push(`/dashboard/properties?submitted=1`);
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t("common.error"));
      setPending(false);
    }
  }

  async function removeImage(id: string) {
    if (!initial?.id) return;
    await apiSend(`/api/properties/${initial.id}/media?imageId=${id}`, "DELETE", undefined, t);
    setImages((current) => current.filter((image) => image.id !== id));
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-4 rounded-3xl border border-line bg-surface p-5">
      {initial?.status === "APPROVED" && <p className="rounded-2xl bg-chip px-4 py-3 text-sm">{t("warn.rereview")}</p>}
      {initial?.rejectionReason ? <p className="rounded-2xl bg-chip px-4 py-3 text-sm text-danger">{String(initial.rejectionReason)}</p> : null}
      <div className="grid gap-3 md:grid-cols-2">
        <Field label={t("form.title")}><input name="title" required minLength={5} className={input} defaultValue={String(initial?.originalTitle ?? initial?.title ?? "")} /></Field>
        <Field label={t("form.category")}>
          <select name="categoryId" required className={input} defaultValue={String(initial?.categoryId ?? "")}>
            <option value="">{t("common.none")}</option>
            {categories.map((category) => <option key={category.id} value={category.id}>{locale === "en" ? category.nameEn : category.nameNe}</option>)}
          </select>
        </Field>
        <Field label={t("form.type")}>
          <select name="listingType" className={input} defaultValue={String(initial?.listingType ?? "RENT")}>
            <option value="RENT">{t("nav.rent")}</option>
            <option value="SALE">{t("nav.buy")}</option>
          </select>
        </Field>
        <Field label={t("form.price")}><input name="price" type="number" min="1" required className={input} defaultValue={initial?.price == null ? "" : String(initial.price)} /></Field>
      </div>
      <Field label={t("form.description")}><textarea name="description" required minLength={20} rows={5} className={input} defaultValue={String(initial?.originalDescription ?? initial?.description ?? "")} /></Field>
      <label className="flex items-center gap-2 text-sm"><input name="negotiable" type="checkbox" defaultChecked={Boolean(initial?.negotiable)} />{t("form.negotiable")}</label>
      <LocationFields value={location} onChange={setLocation} />
      <div className="grid gap-3 md:grid-cols-2">
        <Field label={t("form.area")}><input name="areaName" className={input} defaultValue={String(initial?.areaName ?? "")} /></Field>
        <Field label={t("form.address")}><input name="address" className={input} defaultValue={String(initial?.address ?? "")} /></Field>
        <Field label={t("form.lat")}><input name="latitude" type="number" step="any" className={input} defaultValue={initial?.latitude == null ? "" : String(initial.latitude)} /></Field>
        <Field label={t("form.lng")}><input name="longitude" type="number" step="any" className={input} defaultValue={initial?.longitude == null ? "" : String(initial.longitude)} /></Field>
      </div>
      <button type="button" className="justify-self-start rounded-full border border-line px-4 py-2 text-sm" onClick={() => navigator.geolocation?.getCurrentPosition((position) => {
        const lat = document.querySelector<HTMLInputElement>("input[name=latitude]");
        const lng = document.querySelector<HTMLInputElement>("input[name=longitude]");
        if (lat) lat.value = String(position.coords.latitude);
        if (lng) lng.value = String(position.coords.longitude);
      })}>{t("form.useLocation")}</button>
      <div className="grid gap-3 md:grid-cols-3">
        <Field label={t("form.bedrooms")}><input name="bedrooms" type="number" min="0" className={input} defaultValue={initial?.bedrooms == null ? "" : String(initial.bedrooms)} /></Field>
        <Field label={t("form.bathrooms")}><input name="bathrooms" type="number" min="0" className={input} defaultValue={initial?.bathrooms == null ? "" : String(initial.bathrooms)} /></Field>
        <Field label={t("form.kitchens")}><input name="kitchens" type="number" min="0" className={input} defaultValue={initial?.kitchens == null ? "" : String(initial.kitchens)} /></Field>
        <Field label={t("form.floor")}><input name="floorNumber" type="number" min="0" className={input} defaultValue={initial?.floorNumber == null ? "" : String(initial.floorNumber)} /></Field>
        <Field label={t("form.totalFloors")}><input name="totalFloors" type="number" min="0" className={input} defaultValue={initial?.totalFloors == null ? "" : String(initial.totalFloors)} /></Field>
        <Field label={t("form.size")}><input name="size" className={input} defaultValue={String(initial?.size ?? "")} /></Field>
        <Field label={t("form.furnished")}>
          <select name="furnished" className={input} defaultValue={String(initial?.furnished ?? "NOT_APPLICABLE")}>
            {["FURNISHED", "SEMI_FURNISHED", "UNFURNISHED", "NOT_APPLICABLE"].map((item) => <option key={item} value={item}>{t(`furnished.${item}`)}</option>)}
          </select>
        </Field>
        <Field label={t("form.available")}><input name="availableFrom" type="date" className={input} defaultValue={String(initial?.availableFrom ?? "")} /></Field>
      </div>
      <label className="flex items-center gap-2 text-sm"><input name="parking" type="checkbox" defaultChecked={Boolean(initial?.parking)} />{t("form.parking")}</label>
      <div className="grid gap-3 md:grid-cols-2">
        <Field label={t("form.ownerName")}><input name="ownerName" required className={input} defaultValue={String(initial?.ownerName ?? "")} /></Field>
        <Field label={t("form.contactPhone")}><input name="contactPhone" required className={input} defaultValue={String(initial?.contactPhone ?? "")} /></Field>
        <Field label={t("form.whatsapp")}><input name="whatsapp" className={input} defaultValue={String(initial?.whatsapp ?? "")} /></Field>
        <Field label={t("form.contactPref")}>
          <select name="contactPreference" className={input} defaultValue={String(initial?.contactPreference ?? "either")}>
            <option value="call">{t("form.prefCall")}</option>
            <option value="whatsapp">{t("form.prefWhatsapp")}</option>
            <option value="either">{t("form.prefEither")}</option>
          </select>
        </Field>
      </div>
      {images.length > 0 && (
        <div className="grid grid-cols-3 gap-2">
          {images.map((image) => (
            <div key={image.id} className="relative">
              {image.isVideo ? <video src={image.url} className="h-24 w-full rounded-xl object-cover" /> : <img src={image.url} alt="" className="h-24 w-full rounded-xl object-cover" />}
              <button type="button" className="absolute right-1 top-1 rounded-full bg-surface px-2 text-xs" onClick={() => removeImage(image.id)}>{t("common.delete")}</button>
            </div>
          ))}
        </div>
      )}
      {mode === "edit" && (
        <fieldset className="grid gap-3 rounded-2xl border border-line p-4">
          <legend className="px-1 text-sm font-medium">{t("form.translation")}</legend>
          <p className="text-sm text-muted">{t("form.original")}</p>
          {initial?.translationStatus ? <p className="text-sm">{t("form.translationStatus")}: {String(initial.translationStatus)}{initial.translationError ? ` — ${String(initial.translationError)}` : ""}</p> : null}
          <div className="grid gap-3 md:grid-cols-2">
            <Field label={t("form.titleEn")}><input name="titleEn" className={input} defaultValue={String(initial?.titleEn ?? "")} /></Field>
            <Field label={t("form.titleNe")}><input name="titleNe" className={input} defaultValue={String(initial?.titleNe ?? "")} /></Field>
          </div>
          <Field label={t("form.descriptionEn")}><textarea name="descriptionEn" rows={4} className={input} defaultValue={String(initial?.descriptionEn ?? "")} /></Field>
          <Field label={t("form.descriptionNe")}><textarea name="descriptionNe" rows={4} className={input} defaultValue={String(initial?.descriptionNe ?? "")} /></Field>
          <button type="button" className="justify-self-start rounded-full border border-line px-4 py-2 text-sm" onClick={async () => {
            if (!initial?.id) return;
            setError("");
            try {
              await apiSend(`/api/properties/${initial.id}/translate`, "POST", {}, t);
              router.refresh();
            } catch (caught) {
              setError(caught instanceof Error ? caught.message : t("common.error"));
            }
          }}>{t("form.retryTranslation")}</button>
        </fieldset>
      )}
      <Field label={t("form.photos")}><input name="files" type="file" accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm" multiple className={input} /></Field>
      <fieldset className="grid gap-2 rounded-2xl border border-line p-4">
        <legend className="px-1 text-sm font-medium">{t("form.duration")}</legend>
        <div className="flex flex-wrap gap-2">
          {durations.map((days) => (
            <label key={days} className={`cursor-pointer rounded-full border px-3 py-1.5 text-sm ${duration === days ? "border-brand bg-chip" : "border-line"}`}>
              <input className="sr-only" type="radio" name="durationDays" value={days} checked={duration === days} onChange={() => setDuration(days)} />
              {t("form.durationDays").replace("{days}", String(days))}
            </label>
          ))}
        </div>
        <p className="text-sm text-muted">{t("form.expiresEstimate").replace("{days}", String(duration)).replace("{date}", expiresLabel)}</p>
      </fieldset>
      {error && <p className="text-sm text-danger" role="alert">{error}</p>}
      <div className="flex flex-wrap gap-2">
        {(initial?.status == null || initial.status === "DRAFT" || initial.status === "REJECTED") && (
          <button type="submit" disabled={pending} onClick={() => { intent.current = "draft"; }} className="rounded-full border border-line px-4 py-2">{pending ? t("common.loading") : t("cta.draft")}</button>
        )}
        <button type="submit" disabled={pending} onClick={() => { intent.current = "submit"; }} className="rounded-full bg-brand px-4 py-2 text-on-brand">{pending ? t("common.loading") : initial?.status === "REJECTED" ? t("cta.resubmit") : t("cta.submitReview")}</button>
      </div>
    </form>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="grid gap-1 text-sm">{label}{children}</label>;
}
