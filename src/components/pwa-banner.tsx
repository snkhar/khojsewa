"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useI18n } from "@/components/providers";
import { bannerDecision, type PwaConfig } from "@/server/pwa";

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };
type Platform = "ios" | "android" | "desktop";

function platformOf(): Platform {
  const ua = navigator.userAgent;
  const ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  if (ios) return "ios";
  if (/Android/i.test(ua)) return "android";
  return "desktop";
}

function installedNow() {
  const nav = navigator as Navigator & { standalone?: boolean };
  return window.matchMedia("(display-mode: standalone)").matches || nav.standalone === true || localStorage.getItem("ks_pwa_installed") === "1";
}

export function PwaBanner({ config }: { config: PwaConfig }) {
  const { t } = useI18n();
  const pathname = usePathname();
  const [platform, setPlatform] = useState<Platform | null>(null);
  const [deferred, setDeferred] = useState<InstallEvent | null>(null);
  const [ready, setReady] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    let cancelled = false;
    if (!config.enabled) {
      void navigator.serviceWorker.getRegistrations().then((registrations) => {
        if (cancelled) return;
        for (const registration of registrations) {
          const script = registration.active?.scriptURL || registration.waiting?.scriptURL || registration.installing?.scriptURL || "";
          if (script.endsWith("/sw.js")) void registration.unregister();
        }
      });
      return () => { cancelled = true; };
    }
    void navigator.serviceWorker.register("/sw.js");
    return () => { cancelled = true; };
  }, [config.enabled]);

  useEffect(() => {
    const onPrompt = (event: Event) => {
      if (!config.enabled || !config.showBanner) return;
      event.preventDefault();
      setDeferred(event as InstallEvent);
    };
    const onInstalled = () => {
      localStorage.setItem("ks_pwa_installed", "1");
      setInstalled(true);
      setReady(false);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, [config.enabled, config.showBanner]);

  useEffect(() => {
    if (!config.enabled || !config.showBanner) {
      setReady(false);
      return;
    }
    if (installedNow()) {
      setInstalled(true);
      setReady(false);
      return;
    }
    setInstalled(false);
    const hiddenUntil = Number(localStorage.getItem("ks_pwa_hide_until") || 0);
    if (hiddenUntil > Date.now()) {
      setDismissed(true);
      setReady(false);
      return;
    }
    setDismissed(false);
    const kind = platformOf();
    setPlatform(kind);
    const allowed = (kind === "ios" && config.ios) || (kind === "android" && config.android) || (kind === "desktop" && config.desktop);
    if (!allowed) {
      setReady(false);
      return;
    }
    const timer = window.setTimeout(() => setReady(true), config.delaySeconds * 1000);
    return () => window.clearTimeout(timer);
  }, [config]);

  const decision = bannerDecision({
    enabled: config.enabled,
    showBanner: config.showBanner,
    android: config.android,
    ios: config.ios,
    desktop: config.desktop,
    scope: config.scope,
    path: pathname || "/",
    platform: platform ?? "other",
    installed,
    dismissed,
    hasInstallEvent: Boolean(deferred),
    ready,
  });
  const show = decision !== "hidden";

  useEffect(() => {
    if (!show) {
      setEntered(false);
      document.documentElement.style.removeProperty("--pwa-banner-space");
      return;
    }
    document.documentElement.style.setProperty("--pwa-banner-space", platform === "ios" ? "16rem" : "7.5rem");
    if (!config.animate) {
      setEntered(true);
      return () => document.documentElement.style.removeProperty("--pwa-banner-space");
    }
    const frame = window.requestAnimationFrame(() => setEntered(true));
    return () => {
      window.cancelAnimationFrame(frame);
      document.documentElement.style.removeProperty("--pwa-banner-space");
    };
  }, [show, platform, config.animate]);

  if (!show || !platform) return null;

  function dismiss() {
    const days = config.remindDays <= 0 ? 365 * 5 : config.remindDays;
    localStorage.setItem("ks_pwa_hide_until", String(Date.now() + days * 86400000));
    setDismissed(true);
    setReady(false);
  }

  async function install() {
    if (platform === "ios" || !deferred) return;
    await deferred.prompt();
    const choice = await deferred.userChoice;
    setDeferred(null);
    if (choice.outcome === "accepted") {
      localStorage.setItem("ks_pwa_installed", "1");
      setReady(false);
    }
  }

  return (
    <div
      className={`fixed left-3 right-3 z-30 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] md:bottom-[max(1rem,env(safe-area-inset-bottom))] md:left-auto md:right-4 md:w-[26rem] ${config.animate ? "transition-transform duration-500" : ""} ${entered ? "translate-y-0" : "translate-y-[140%]"}`}
    >
      <div className="rounded-3xl border border-line bg-card p-3 text-ink shadow-lg" style={config.background ? { backgroundImage: `linear-gradient(color-mix(in srgb, var(--card) 88%, transparent), color-mix(in srgb, var(--card) 92%, transparent)), url(${config.background})`, backgroundSize: "cover", backgroundPosition: "center" } : undefined}>
        <div className="flex items-center gap-3">
          <img src={config.icon || "/icons/192"} alt="" className="h-12 w-12 shrink-0 rounded-2xl border border-line object-cover" />
          <div className="min-w-0">
            <p className="truncate font-semibold">{config.name}</p>
            <p className="line-clamp-2 text-sm text-muted">{config.description}</p>
          </div>
        </div>
        {decision === "ios-guide" && <p className="mt-3 text-sm text-muted">{t("pwa.iosSteps")}</p>}
        <div className="mt-3 flex gap-2">
          <button type="button" className="rounded-full bg-button px-4 py-2 text-sm font-semibold text-button-text" onClick={() => void install()}>{config.installText}</button>
          <button type="button" className="rounded-full border border-line px-4 py-2 text-sm" onClick={dismiss}>{config.dismissText}</button>
        </div>
      </div>
    </div>
  );
}
