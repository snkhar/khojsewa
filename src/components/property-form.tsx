"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useI18n } from "@/components/providers";
import { apiSend } from "@/components/api";
import { LocationFields } from "@/components/location-fields";
import { CharHint, ImageSizeHint } from "@/components/field-hints";
import { formatDate, formatMoney } from "@/lib/format";
import { propertyDetails, type PropertyDetail } from "@/lib/property-fields";

type Category = { id: string; nameEn: string; nameNe: string; slug: string; defaultType: "RENT" | "SALE" | null };
type Unlock = { days: number; amount: number; currency: string; state: "locked" | "pending" | "approved" };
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
  unlocks = [],
  bypassUnlock = false,
}: {
  categories: Category[];
  mode: "create" | "edit";
  durations: number[];
  defaultDays: number;
  serverNow: string;
  timeZone: string;
  unlocks?: Unlock[];
  bypassUnlock?: boolean;
  initial?: Record<string, unknown> & { id?: string; images?: Image[]; status?: string };
}) {
  const { t, locale } = useI18n();
  const router = useRouter();
  const intent = useRef<"draft" | "submit">("submit");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [locating, setLocating] = useState(false);
  const [locateNote, setLocateNote] = useState("");
  const [listingType, setListingType] = useState<"RENT" | "SALE">(initial?.listingType === "SALE" ? "SALE" : "RENT");
  const [categoryId, setCategoryId] = useState(String(initial?.categoryId ?? ""));
  const [location, setLocation] = useState({
    provinceId: String(initial?.provinceId ?? ""),
    districtId: String(initial?.districtId ?? ""),
    cityId: String(initial?.cityId ?? ""),
  });
  const [coords, setCoords] = useState({
    latitude: initial?.latitude == null ? "" : String(initial.latitude),
    longitude: initial?.longitude == null ? "" : String(initial.longitude),
  });
  const [images, setImages] = useState<Image[]>(initial?.images ?? []);
  const offers = new Map(unlocks.map((item) => [item.days, item]));
  const locked = (days: number) => {
    if (bypassUnlock) return false;
    const offer = offers.get(days);
    return Boolean(offer && offer.state !== "approved");
  };
  const starting = durations.includes(Number(initial?.durationDays)) ? Number(initial?.durationDays) : defaultDays;
  const [duration, setDuration] = useState(!locked(starting) ? starting : durations.find((days) => !locked(days)) ?? starting);
  const [asked, setAsked] = useState<number[]>([]);
  const expiresLabel = formatDate(new Date(new Date(serverNow).getTime() + duration * 86_400_000), locale, timeZone);
  const visibleCategories = categories.filter((category) => !category.defaultType || category.defaultType === listingType);
  const category = categories.find((item) => item.id === categoryId);
  const details = category ? propertyDetails(category.slug) : [];
  const show = (key: PropertyDetail) => details.includes(key);

  function chooseType(next: "RENT" | "SALE") {
    setListingType(next);
    const current = categories.find((item) => item.id === categoryId);
    if (current?.defaultType && current.defaultType !== next) setCategoryId("");
  }

  function useLocation() {
    if (!navigator.geolocation) {
      setLocateNote(t("form.locateUnavailable"));
      return;
    }
    setLocating(true);
    setLocateNote("");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setCoords({
          latitude: position.coords.latitude.toFixed(6),
          longitude: position.coords.longitude.toFixed(6),
        });
        setLocateNote(t("form.located"));
        setLocating(false);
      },
      () => {
        setLocateNote(t("form.locateDenied"));
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 },
    );
  }

  async function askUnlock(days: number) {
    setPending(true);
    setError("");
    try {
      await apiSend("/api/listing-unlocks", "POST", { days }, t);
      setAsked((current) => current.includes(days) ? current : [...current, days]);
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t("common.error"));
    } finally {
      setPending(false);
    }
  }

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
      categoryId,
      listingType,
      description: String(form.get("description") ?? ""),
      price: Number(form.get("price") ?? 0),
      negotiable: form.get("negotiable") === "on",
      ...location,
      provinceId: location.provinceId || null,
      districtId: location.districtId || null,
      cityId: location.cityId || null,
      areaName: String(form.get("areaName") ?? ""),
      address: String(form.get("address") ?? ""),
      latitude: coords.latitude === "" ? null : Number(coords.latitude),
      longitude: coords.longitude === "" ? null : Number(coords.longitude),
      bedrooms: num("bedrooms"),
      bathrooms: num("bathrooms"),
      bathroomType: form.get("bathroomType") === "ATTACHED" || form.get("bathroomType") === "COMMON" ? String(form.get("bathroomType")) : null,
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
    <form onSubmit={onSubmit} className="grid min-w-0 gap-4">
      {initial?.status === "APPROVED" && <p className="rounded-2xl bg-chip px-4 py-3 text-sm">{t("warn.rereview")}</p>}
      {initial?.rejectionReason ? <p className="rounded-2xl bg-chip px-4 py-3 text-sm text-danger">{String(initial.rejectionReason)}</p> : null}

      <Section title={t("form.sectionListing")}>
        <Field label={t("form.title")} min={5} max={140}><input name="title" required minLength={5} maxLength={140} className={input} defaultValue={String(initial?.originalTitle ?? initial?.title ?? "")} /></Field>
        <div className="grid gap-1 text-sm">
          {t("form.type")}
          <div className="grid grid-cols-2 gap-2">
            {(["RENT", "SALE"] as const).map((type) => (
              <label key={type} className={`cursor-pointer rounded-2xl border px-3 py-2.5 text-center ${listingType === type ? "border-brand bg-chip" : "border-line"}`}>
                <input className="sr-only" type="radio" name="listingType" value={type} checked={listingType === type} onChange={() => chooseType(type)} />
                {type === "RENT" ? t("nav.rent") : t("card.sale")}
              </label>
            ))}
          </div>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          <Field label={t("form.category")}>
            <select name="categoryId" required className={input} value={categoryId} onChange={(event) => setCategoryId(event.target.value)}>
              <option value="">{t("common.none")}</option>
              {visibleCategories.map((item) => <option key={item.id} value={item.id}>{locale === "en" ? item.nameEn : item.nameNe}</option>)}
            </select>
          </Field>
          <Field label={listingType === "RENT" ? t("form.priceRent") : t("form.priceSale")}>
            <input name="price" type="number" min="1" required className={input} defaultValue={initial?.price == null ? "" : String(initial.price)} />
          </Field>
        </div>
        <label className="flex items-center gap-2 text-sm"><input name="negotiable" type="checkbox" defaultChecked={Boolean(initial?.negotiable)} />{t("form.negotiable")}</label>
        <Field label={t("form.description")} min={20} max={8000}><textarea name="description" required minLength={20} maxLength={8000} rows={5} className={input} defaultValue={String(initial?.originalDescription ?? initial?.description ?? "")} /></Field>
      </Section>

      <Section title={t("form.sectionPlace")}>
        <LocationFields value={location} onChange={setLocation} />
        <div className="grid gap-3 md:grid-cols-2">
          <Field label={t("form.area")}><input name="areaName" className={input} defaultValue={String(initial?.areaName ?? "")} /></Field>
          <Field label={t("form.address")}><input name="address" className={input} defaultValue={String(initial?.address ?? "")} /></Field>
        </div>
        <div className="rounded-2xl border border-dashed border-line p-4">
          <p className="text-sm text-muted">{t("form.locateHelp")}</p>
          <button type="button" disabled={locating} className="mt-3 rounded-full bg-brand px-4 py-2 text-sm text-on-brand disabled:opacity-50" onClick={useLocation}>
            {locating ? t("common.loading") : t("form.useLocation")}
          </button>
          {locateNote ? <p className="mt-2 text-sm" role="status">{locateNote}</p> : null}
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            <Field label={`${t("form.lat")} · ${t("form.optional")}`}>
              <input name="latitude" type="number" step="any" className={input} value={coords.latitude} onChange={(event) => setCoords((current) => ({ ...current, latitude: event.target.value }))} />
            </Field>
            <Field label={`${t("form.lng")} · ${t("form.optional")}`}>
              <input name="longitude" type="number" step="any" className={input} value={coords.longitude} onChange={(event) => setCoords((current) => ({ ...current, longitude: event.target.value }))} />
            </Field>
          </div>
        </div>
      </Section>

      <Section title={t("form.sectionDetails")}>
        {category ? (
          <div className="grid gap-3 md:grid-cols-3">
            {show("bedrooms") && <Field label={category.slug === "room-rent" ? t("form.rooms") : t("form.bedrooms")}><input name="bedrooms" type="number" min="0" max="50" className={input} defaultValue={initial?.bedrooms == null ? "" : String(initial.bedrooms)} /></Field>}
            {category.slug === "room-rent" && (
              <Field label={t("form.bathroomType")}>
                <select name="bathroomType" className={input} defaultValue={String(initial?.bathroomType ?? "")}>
                  <option value="">{t("common.none")}</option>
                  <option value="ATTACHED">{t("form.bathAttached")}</option>
                  <option value="COMMON">{t("form.bathCommon")}</option>
                </select>
              </Field>
            )}
            {show("bathrooms") && <Field label={t("form.bathrooms")}><input name="bathrooms" type="number" min="0" className={input} defaultValue={initial?.bathrooms == null ? "" : String(initial.bathrooms)} /></Field>}
            {show("kitchens") && <Field label={t("form.kitchens")}><input name="kitchens" type="number" min="0" className={input} defaultValue={initial?.kitchens == null ? "" : String(initial.kitchens)} /></Field>}
            {show("floor") && <Field label={t("form.floor")}><input name="floorNumber" type="number" min="0" className={input} defaultValue={initial?.floorNumber == null ? "" : String(initial.floorNumber)} /></Field>}
            {show("floors") && <Field label={t("form.totalFloors")}><input name="totalFloors" type="number" min="0" className={input} defaultValue={initial?.totalFloors == null ? "" : String(initial.totalFloors)} /></Field>}
            {show("size") && <Field label={category.slug === "land-sale" ? t("form.sizeLand") : category.slug === "room-rent" ? t("form.roomSize") : t("form.size")}><input name="size" className={input} defaultValue={String(initial?.size ?? "")} /></Field>}
            {show("furnished") && (
              <Field label={t("form.furnished")}>
                <select name="furnished" className={input} defaultValue={String(initial?.furnished ?? "NOT_APPLICABLE")}>
                  {["FURNISHED", "SEMI_FURNISHED", "UNFURNISHED", "NOT_APPLICABLE"].map((item) => <option key={item} value={item}>{t(`furnished.${item}`)}</option>)}
                </select>
              </Field>
            )}
            {show("available") && <Field label={t("form.available")}><input name="availableFrom" type="date" className={input} defaultValue={String(initial?.availableFrom ?? "")} /></Field>}
            {show("parking") && <label className="flex items-center gap-2 self-end text-sm"><input name="parking" type="checkbox" defaultChecked={Boolean(initial?.parking)} />{t("form.parking")}</label>}
          </div>
        ) : <p className="text-sm text-muted">{t("form.detailsWait")}</p>}
      </Section>

      <Section title={`${t("form.photos")} / ${t("form.video")}`}>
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
        <Field label={t("form.photos")}><input name="files" type="file" accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm" multiple className={input} /><ImageSizeHint size="1200×800" /></Field>
      </Section>

      {mode === "edit" && (
        <fieldset className="grid gap-3 rounded-3xl border border-line bg-surface p-5">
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

      <Section title={t("form.sectionContact")}>
        <div className="grid gap-3 md:grid-cols-2">
          <Field label={t("form.ownerName")} min={2} max={80}><input name="ownerName" required minLength={2} maxLength={80} className={input} defaultValue={String(initial?.ownerName ?? "")} /></Field>
          <Field label={t("form.contactPhone")} min={7} max={20}><input name="contactPhone" required minLength={7} maxLength={20} className={input} defaultValue={String(initial?.contactPhone ?? "")} /></Field>
          <Field label={t("form.whatsapp")}><input name="whatsapp" className={input} defaultValue={String(initial?.whatsapp ?? "")} /></Field>
          <Field label={t("form.contactPref")}>
            <select name="contactPreference" className={input} defaultValue={String(initial?.contactPreference ?? "either")}>
              <option value="call">{t("form.prefCall")}</option>
              <option value="whatsapp">{t("form.prefWhatsapp")}</option>
              <option value="either">{t("form.prefEither")}</option>
            </select>
          </Field>
        </div>
      </Section>

      <section className="min-w-0 rounded-3xl border border-line bg-surface p-5">
        <h2 className="text-base font-semibold leading-snug">{t("form.duration")}</h2>
        <div className="mt-3 grid gap-2">
          {durations.map((days) => {
            const offer = offers.get(days);
            const sent = asked.includes(days) || offer?.state === "pending";
            const selectable = !locked(days);
            return (
              <div key={days} className={`grid min-w-0 gap-2 rounded-2xl border p-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center ${duration === days ? "border-brand bg-chip" : "border-line"}`}>
                <label className={`flex min-w-0 items-center gap-2 text-sm ${selectable ? "cursor-pointer" : "opacity-70"}`}>
                  <input type="radio" name="durationDays" value={days} checked={duration === days} disabled={!selectable} onChange={() => setDuration(days)} />
                  <span>{t("form.durationDays").replace("{days}", String(days))}</span>
                </label>
                {!offer && <span className="text-sm text-muted">{t("form.tierFree")}</span>}
                {offer && !bypassUnlock && (
                  <div className="flex min-w-0 flex-wrap items-center gap-2 text-sm">
                    <span>{offer.amount > 0 ? formatMoney(offer.amount, offer.currency, locale) : t("form.unlockPriceMissing")}</span>
                    {offer.state === "approved" && <span className="text-ok">{t("form.unlockReady")}</span>}
                    {sent && offer.state !== "approved" && <span className="text-muted">{t("form.unlockPending")}</span>}
                    {offer.state === "locked" && !sent && (
                      <button type="button" disabled={pending || !(offer.amount > 0)} className="rounded-full border border-line px-3 py-1" onClick={() => void askUnlock(days)}>{t("form.unlock")}</button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
        <p className="mt-3 text-sm leading-relaxed text-muted">{t("form.expiresEstimate").replace("{days}", String(duration)).replace("{date}", expiresLabel)}</p>
      </section>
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

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="grid min-w-0 gap-3 rounded-3xl border border-line bg-surface p-5">
      <h2 className="text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function Field({ label, min, max, children }: { label: string; min?: number; max?: number; children: React.ReactNode }) {
  return <label className="grid gap-1 text-sm">{label}{children}{(min || max) ? <CharHint min={min} max={max} /> : null}</label>;
}
