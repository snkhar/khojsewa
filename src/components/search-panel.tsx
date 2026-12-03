"use client";

import { useState } from "react";
import { useI18n } from "@/components/providers";
import { placeName } from "@/lib/format";

export function SearchPanel({ cities, variant = "plain", label }: { cities: { id: string; name: string; nameNe: string }[]; variant?: "plain" | "hero"; label?: string }) {
  const { t, locale } = useI18n();
  const [tab, setTab] = useState<"rent" | "buy" | "businesses">("rent");
  const [q, setQ] = useState("");
  const [cityId, setCityId] = useState("");
  const tabs = [
    ["rent", "search.rent"],
    ["buy", "search.buy"],
    ["businesses", "search.businesses"],
  ] as const;

  return (
    <form
      className={variant === "hero"
        ? "ks-hero-search rounded-3xl border border-white/20 bg-black/35 p-3 text-white shadow-[0_20px_60px_rgba(0,0,0,.28)] backdrop-blur-md"
        : "rounded-3xl border border-line bg-surface p-3 shadow-[var(--shadow)]"}
      onSubmit={(event) => {
        event.preventDefault();
        const params = new URLSearchParams();
        if (q.trim()) params.set("q", q.trim());
        if (cityId) params.set("cityId", cityId);
        const path = tab === "rent" ? "/rent" : tab === "buy" ? "/buy" : "/businesses";
        window.location.href = `${path}?${params.toString()}`;
      }}
    >
      <div className={`grid grid-cols-3 gap-1 rounded-2xl p-1 ${variant === "hero" ? "bg-white/10" : "bg-chip"}`}>
        {tabs.map(([value, key]) => (
          <button key={value} type="button" aria-pressed={tab === value} className={`rounded-xl px-3 py-2 text-sm ${tab === value ? (variant === "hero" ? "bg-white font-medium text-[#10211f]" : "bg-surface font-medium text-ink shadow-sm") : ""}`} onClick={() => setTab(value)}>
            {t(key)}
          </button>
        ))}
      </div>
      <div className="mt-3 grid gap-2 md:grid-cols-[1fr_1fr_auto]">
        <input className={`rounded-2xl border px-4 py-3 outline-none focus:border-brand ${variant === "hero" ? "border-white/15 bg-white/10 placeholder:text-white/60" : "border-line bg-bg"}`} placeholder={t("search.keywordPh")} value={q} onChange={(event) => setQ(event.target.value)} aria-label={t("search.keyword")} />
        <select className={`rounded-2xl border px-4 py-3 ${variant === "hero" ? "border-white/15 bg-white/10" : "border-line bg-bg"}`} value={cityId} onChange={(event) => setCityId(event.target.value)} aria-label={t("search.location")}>
          <option value="">{t("search.anyLocation")}</option>
          {cities.map((city) => (
            <option key={city.id} value={city.id}>{placeName(locale, city)}</option>
          ))}
        </select>
        <button className="rounded-2xl bg-brand px-5 py-3 font-medium text-on-brand" type="submit">{label || t("search.submit")}</button>
      </div>
    </form>
  );
}
