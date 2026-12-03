"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useI18n } from "@/components/providers";
import { apiSend } from "@/components/api";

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
}) {
  const { t, locale } = useI18n();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [days, setDays] = useState(durations.includes(defaultDays) ? defaultDays : durations[0]);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const expiresLabel = new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "ne-NP", { timeZone, dateStyle: "medium" }).format(
    new Date(new Date(serverNow).getTime() + days * 86_400_000),
  );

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
            <div className="flex flex-wrap gap-2">
              {durations.map((option) => (
                <button key={option} type="button" className={`rounded-full border px-3 py-1.5 text-sm ${days === option ? "border-brand bg-chip" : "border-line"}`} onClick={() => setDays(option)}>
                  {t("form.durationDays").replace("{days}", String(option))}
                </button>
              ))}
            </div>
            <p className="text-sm">{t("form.expiresEstimate").replace("{days}", String(days)).replace("{date}", expiresLabel)}</p>
            {error && <p className="text-sm text-danger" role="alert">{error}</p>}
            <div className="flex gap-2">
              <button type="button" className="rounded-full border border-line px-4 py-2 text-sm" onClick={() => setOpen(false)}>{t("common.cancel")}</button>
              <button type="button" disabled={pending} className="rounded-full bg-brand px-4 py-2 text-sm text-on-brand" onClick={confirm}>{pending ? t("common.loading") : t("dash.renewConfirm")}</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
