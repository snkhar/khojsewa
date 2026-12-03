"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { apiSend } from "@/components/api";
import { useI18n } from "@/components/providers";
import type { PwaConfig } from "@/server/pwa";

const input = "w-full rounded-2xl border border-line bg-bg px-3 py-2 text-sm";

export function PwaSettingsForm({ initial }: { initial: PwaConfig }) {
  const { t } = useI18n();
  const router = useRouter();
  const [config, setConfig] = useState(initial);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  function set<K extends keyof PwaConfig>(key: K, value: PwaConfig[K]) {
    setConfig((current) => ({ ...current, [key]: value }));
  }

  return (
    <form className="grid gap-4 rounded-3xl border border-line bg-surface p-4" onSubmit={(event) => {
      event.preventDefault();
      setPending(true);
      setError("");
      void apiSend("/api/settings", "PATCH", { pwa_config: JSON.stringify(config) }, t)
        .then(() => router.refresh())
        .catch((caught) => setError(caught instanceof Error ? caught.message : t("common.error")))
        .finally(() => setPending(false));
    }}>
      <div>
        <h2 className="text-xl font-semibold">{t("admin.pwa")}</h2>
        <p className="mt-1 text-sm text-muted">{t("admin.pwaHelp")}</p>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        <Toggle label={t("admin.pwaEnabled")} checked={config.enabled} onChange={(value) => set("enabled", value)} />
        <Toggle label={t("admin.pwaBanner")} checked={config.showBanner} onChange={(value) => set("showBanner", value)} />
        <Toggle label={t("admin.pwaAndroid")} checked={config.android} onChange={(value) => set("android", value)} />
        <Toggle label={t("admin.pwaIos")} checked={config.ios} onChange={(value) => set("ios", value)} />
        <Toggle label={t("admin.pwaDesktop")} checked={config.desktop} onChange={(value) => set("desktop", value)} />
        <Toggle label={t("admin.pwaAnimate")} checked={config.animate} onChange={(value) => set("animate", value)} />
      </div>
      <label className="grid gap-1 text-sm">{t("admin.pwaName")}<input className={input} value={config.name} maxLength={40} onChange={(event) => set("name", event.target.value)} /></label>
      <label className="grid gap-1 text-sm">{t("admin.pwaDescription")}<textarea className={input} rows={2} value={config.description} maxLength={140} onChange={(event) => set("description", event.target.value)} /></label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1 text-sm">{t("admin.pwaInstall")}<input className={input} value={config.installText} maxLength={32} onChange={(event) => set("installText", event.target.value)} /></label>
        <label className="grid gap-1 text-sm">{t("admin.pwaDismiss")}<input className={input} value={config.dismissText} maxLength={32} onChange={(event) => set("dismissText", event.target.value)} /></label>
      </div>
      <label className="grid gap-1 text-sm">{t("admin.pwaIcon")}<input className={input} value={config.icon} placeholder="/brand/logo.png" onChange={(event) => set("icon", event.target.value)} /></label>
      <label className="grid gap-1 text-sm">{t("admin.pwaBackground")}<input className={input} value={config.background} placeholder="/uploads/banner.jpg" onChange={(event) => set("background", event.target.value)} /></label>
      <p className="text-xs text-muted">{t("admin.pwaMediaHint")}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1 text-sm">{t("admin.pwaDelay")}<input className={input} type="number" min={0} max={60} value={config.delaySeconds} onChange={(event) => set("delaySeconds", Number(event.target.value))} /></label>
        <label className="grid gap-1 text-sm">{t("admin.pwaRemind")}<input className={input} type="number" min={0} max={180} value={config.remindDays} onChange={(event) => set("remindDays", Number(event.target.value))} /></label>
      </div>
      <label className="grid gap-1 text-sm">
        {t("admin.pwaScope")}
        <select className={input} value={config.scope} onChange={(event) => set("scope", event.target.value === "home" ? "home" : "site")}>
          <option value="site">{t("admin.pwaScopeSite")}</option>
          <option value="home">{t("admin.pwaScopeHome")}</option>
        </select>
      </label>
      {error && <p className="text-sm text-danger">{error}</p>}
      <button disabled={pending} className="justify-self-start rounded-full bg-button px-4 py-2 text-sm font-semibold text-button-text" type="submit">{pending ? t("common.loading") : t("admin.saveSettings")}</button>
    </form>
  );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <label className="flex items-center gap-2 rounded-2xl border border-line bg-bg px-3 py-2 text-sm">
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
      {label}
    </label>
  );
}
