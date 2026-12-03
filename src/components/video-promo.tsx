"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CharHint } from "@/components/field-hints";
import { useI18n } from "@/components/providers";
import { apiSend } from "@/components/api";

type PropertyOption = { id: string; title: string; place: string };

export function VideoPromo({
  profile,
  properties,
  priceLabel,
  variant = "banner",
}: {
  profile: { name: string; email: string; phone: string };
  properties: PropertyOption[];
  priceLabel: string;
  variant?: "banner" | "button";
}) {
  const { t } = useI18n();
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [promotion, setPromotion] = useState("property");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [code, setCode] = useState("");

  function open() {
    setError("");
    setCode("");
    setPending(false);
    dialog.current?.showModal();
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = new FormData(event.currentTarget);
    const details = String(form.get("details") ?? "").trim();
    const businessName = String(form.get("businessName") ?? "").trim();
    const propertyId = String(form.get("propertyId") ?? "");
    const property = properties.find((item) => item.id === propertyId);
    if (details.length < 10) {
      setError(t("video.detailsShort"));
      return;
    }
    if (promotion === "business" && businessName.length < 2) {
      setError(t("video.businessRequired"));
      return;
    }
    const contact = String(form.get("contact") ?? "phone");
    const phone = String(form.get("phone") ?? "").trim();
    const subject = (promotion === "property" ? property?.title || t("video.promo.property") : promotion === "business" ? businessName : t("video.promo.other")).slice(0, 140);
    const place = property?.place && property.place.length >= 2 ? property.place : "Nepal";
    const body = new FormData();
    body.set("businessName", subject);
    body.set("contactName", profile.name);
    body.set("phone", phone);
    body.set("whatsapp", contact === "whatsapp" ? phone : "");
    body.set("category", `promo:${promotion}`);
    body.set("location", place);
    body.set("offering", details);
    body.set("videoStyle", String(form.get("videoType") ?? "other"));
    body.set("preferredTime", contact);
    body.set("message", [`Email: ${profile.email}`, property ? `Property: ${property.id}` : ""].filter(Boolean).join("\n"));
    setPending(true);
    setError("");
    try {
      const saved = await apiSend("/api/content-requests", "POST", body, t) as { request?: { requestCode?: string } };
      setCode(saved.request?.requestCode || "");
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t("common.error"));
      setPending(false);
    }
  }

  return (
    <>
      {variant === "banner" ? (
        <section className="relative min-h-56 overflow-hidden rounded-3xl sm:min-h-64">
          <img src="/brand/hero-modern.jpg" alt="" className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#061427]/92 via-[#082033]/78 to-[#0f766e]/35" />
          <div className="relative flex h-full flex-col justify-between gap-4 p-5 sm:p-6">
            <div>
              <span className="grid h-11 w-11 place-items-center rounded-full bg-[#14b8a6] text-[#04221c]" aria-hidden="true">
                <svg viewBox="0 0 24 24" className="h-5 w-5"><path fill="currentColor" d="M9 7.5v9l8-4.5-8-4.5z" /></svg>
              </span>
              <h2 className="mt-3 text-xl font-semibold text-white sm:text-2xl">{t("video.spotlight")}</h2>
              <p className="mt-2 text-sm text-white/85">{t("video.spotlightSub")}</p>
              <p className="mt-3 text-sm font-semibold text-[#7ee7dc]">{t("video.starting", { price: priceLabel })}</p>
            </div>
            <div>
              <button type="button" className="rounded-full bg-[#14b8a6] px-4 py-2 text-sm font-medium text-[#04221c]" onClick={open}>{t("video.requestCta")}</button>
              <p className="mt-2 text-xs text-white/75">{t("video.help")}</p>
              <Link href="/dashboard/requests" className="mt-2 inline-block text-xs text-[#7ee7dc]">{t("video.myRequests")}</Link>
            </div>
          </div>
        </section>
      ) : (
        <button type="button" className="rounded-full bg-brand px-4 py-2 text-sm text-on-brand" onClick={open}>{t("video.requestCta")}</button>
      )}
      <dialog ref={dialog} className="w-[min(100%-1.5rem,40rem)] rounded-3xl border border-line bg-surface p-0 text-ink backdrop:bg-black/60" onClose={() => setPending(false)}>
        <form method="dialog" className="flex justify-end p-3">
          <button className="rounded-full border border-line px-3 py-1 text-sm" value="cancel">{t("common.close")}</button>
        </form>
        {code ? (
          <div className="px-5 pb-6">
            <p className="text-lg font-semibold">{t("video.done")}</p>
            <p className="mt-3 text-sm text-muted">{t("video.code")}</p>
            <p className="mt-1 text-2xl font-semibold tracking-wide">{code}</p>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="grid max-h-[75vh] gap-3 overflow-y-auto px-5 pb-6">
            <h2 className="text-xl font-semibold">{t("video.requestCta")}</h2>
            <p className="text-sm text-muted">{t("video.priceVaries", { price: priceLabel })}</p>
            <label className="grid gap-1 text-sm">{t("auth.name")}<input value={profile.name} readOnly className="w-full rounded-2xl border border-line bg-bg px-3 py-2.5" /></label>
            <label className="grid gap-1 text-sm">{t("auth.email")}<input value={profile.email} readOnly className="w-full rounded-2xl border border-line bg-bg px-3 py-2.5" /></label>
            <label className="grid gap-1 text-sm">{t("auth.phone")}<input name="phone" required minLength={7} maxLength={20} defaultValue={profile.phone} className="w-full rounded-2xl border border-line bg-bg px-3 py-2.5" /><CharHint min={7} max={20} /></label>
            <label className="grid gap-1 text-sm">{t("video.kind")}
              <select name="promotion" value={promotion} onChange={(event) => setPromotion(event.target.value)} className="w-full rounded-2xl border border-line bg-bg px-3 py-2.5">
                <option value="property">{t("video.promo.property")}</option>
                <option value="business">{t("video.promo.business")}</option>
                <option value="other">{t("video.promo.other")}</option>
              </select>
            </label>
            {promotion === "property" && (
              <label className="grid gap-1 text-sm">{t("video.pickProperty")}
                <select name="propertyId" className="w-full rounded-2xl border border-line bg-bg px-3 py-2.5">
                  <option value="">{t("common.none")}</option>
                  {properties.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
                </select>
                <span className="text-xs text-muted">{t("video.optionalProperty")}</span>
              </label>
            )}
            {promotion === "business" && (
              <label className="grid gap-1 text-sm">{t("form.businessName")}<input name="businessName" required minLength={2} maxLength={140} className="w-full rounded-2xl border border-line bg-bg px-3 py-2.5" /><CharHint min={2} max={140} /></label>
            )}
            <label className="grid gap-1 text-sm">{t("form.style")}
              <select name="videoType" defaultValue="showcase" className="w-full rounded-2xl border border-line bg-bg px-3 py-2.5">
                <option value="showcase">{t("video.style.showcase")}</option>
                <option value="business">{t("video.style.business")}</option>
                <option value="social">{t("video.style.social")}</option>
                <option value="other">{t("video.style.other")}</option>
              </select>
            </label>
            <label className="grid gap-1 text-sm">{t("video.details")}<textarea name="details" required minLength={10} maxLength={4000} rows={4} className="w-full rounded-2xl border border-line bg-bg px-3 py-2.5" /><CharHint min={10} max={4000} /></label>
            <fieldset className="grid gap-2 text-sm">
              <legend>{t("video.contactMethod")}</legend>
              {["phone", "email", "whatsapp"].map((item) => (
                <label key={item} className="flex items-center gap-2"><input type="radio" name="contact" value={item} defaultChecked={item === "phone"} />{t(`video.contact.${item}`)}</label>
              ))}
            </fieldset>
            {error && <p className="text-sm text-danger">{error}</p>}
            <button disabled={pending} className="rounded-full bg-brand px-4 py-2.5 text-on-brand" type="submit">{pending ? t("common.loading") : t("video.submit")}</button>
          </form>
        )}
      </dialog>
    </>
  );
}
