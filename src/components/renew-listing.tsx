"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useI18n } from "@/components/providers";
import { apiSend } from "@/components/api";
import { formatDate, formatMoney } from "@/lib/format";

export function RenewListing({
  id,
  title,
  priceLabel,
  place,
  durations,
  defaultDays,
  serverNow,
  timeZone,
  label,
  unlocks = [],
}: {
  id: string;
  title: string;
  priceLabel: string;
  place: string;
  durations: number[];
  defaultDays: number;
  serverNow: string;
  timeZone: string;
  label: string;
  unlocks?: { days: number; amount: number; currency: string; state: "locked" | "pending" | "approved" }[];
}) {
  const { t, locale } = useI18n();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [asked, setAsked] = useState<number[]>([]);
  const offers = new Map(unlocks.map((item) => [item.days, item]));
  const locked = (option: number) => {
    const offer = offers.get(option);
    return Boolean(offer && offer.state !== "approved");
  };
  const preferred = durations.includes(defaultDays) ? defaultDays : durations[0];
  const [days, setDays] = useState(!locked(preferred) ? preferred : durations.find((option) => !locked(option)) ?? preferred);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const expiresLabel = formatDate(new Date(new Date(serverNow).getTime() + days * 86_400_000), locale, timeZone);

  async function confirm() {
    setPending(true);
    setError("");
    try {
      await apiSend(`/api/properties/${id}/renew`, "POST", { durationDays: days }, t);
      setOpen(false);
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t("common.error"));
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <button type="button" className="rounded-full bg-brand px-3 py-1.5 text-sm text-on-brand" onClick={() => setOpen(true)}>{label}</button>
      {open && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-labelledby={`renew-${id}`}>
          <div className="grid w-full max-w-lg gap-3 rounded-3xl bg-surface p-5">
            <h3 id={`renew-${id}`} className="text-xl font-semibold">{t("dash.renewTitle")}</h3>
            <p className="font-medium">{title}</p>
            <p className="text-sm text-muted">{place} · {priceLabel}</p>
            <div className="grid gap-2">
              {durations.map((option) => {
                const offer = offers.get(option);
                const sent = asked.includes(option) || offer?.state === "pending";
                return (
                  <div key={option} className={`grid gap-2 rounded-2xl border p-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center ${days === option ? "border-brand bg-chip" : "border-line"}`}>
                    <button type="button" disabled={locked(option)} className="text-left text-sm disabled:opacity-70" onClick={() => setDays(option)}>
                      {t("form.durationDays").replace("{days}", String(option))}
                    </button>
                    {!offer && <span className="text-sm text-muted">{t("form.tierFree")}</span>}
                    {offer && (
                      <div className="flex flex-wrap items-center gap-2 text-sm">
                        <span>{offer.amount > 0 ? formatMoney(offer.amount, offer.currency, locale) : t("form.unlockPriceMissing")}</span>
                        {offer.state === "approved" && <span>{t("form.unlockReady")}</span>}
                        {sent && offer.state !== "approved" && <span className="text-muted">{t("form.unlockPending")}</span>}
                        {offer.state === "locked" && !sent && (
                          <button type="button" disabled={pending || !(offer.amount > 0)} className="rounded-full border border-line px-3 py-1" onClick={async () => {
                            setPending(true);
                            setError("");
                            try {
                              await apiSend("/api/listing-unlocks", "POST", { days: option }, t);
                              setAsked((current) => current.includes(option) ? current : [...current, option]);
                              router.refresh();
                            } catch (caught) {
                              setError(caught instanceof Error ? caught.message : t("common.error"));
                            } finally {
                              setPending(false);
                            }
                          }}>{t("form.unlock")}</button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            <p className="text-sm">{t("form.expiresEstimate").replace("{days}", String(days)).replace("{date}", expiresLabel)}</p>
            {error && <p className="text-sm text-danger" role="alert">{error}</p>}
            <div className="flex gap-2">
              <button type="button" className="rounded-full border border-line px-4 py-2 text-sm" onClick={() => setOpen(false)}>{t("common.cancel")}</button>
              <button type="button" disabled={pending || locked(days)} className="rounded-full bg-brand px-4 py-2 text-sm text-on-brand disabled:opacity-50" onClick={confirm}>{pending ? t("common.loading") : t("dash.renewConfirm")}</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
