export type PwaConfig = {
  enabled: boolean;
  showBanner: boolean;
  android: boolean;
  ios: boolean;
  desktop: boolean;
  name: string;
  description: string;
  installText: string;
  dismissText: string;
  icon: string;
  background: string;
  delaySeconds: number;
  remindDays: number;
  scope: "home" | "site";
  animate: boolean;
};

export function defaultPwa(): PwaConfig {
  return {
    enabled: false,
    showBanner: true,
    android: true,
    ios: true,
    desktop: true,
    name: "KhojSewa",
    description: "Find Properties, Businesses & Local Services.",
    installText: "Install App",
    dismissText: "Not Now",
    icon: "",
    background: "",
    delaySeconds: 3,
    remindDays: 7,
    scope: "site",
    animate: true,
  };
}

function text(value: unknown, max: number, fallback: string) {
  const clean = String(value ?? "").replace(/<[^>]*>/g, "").replace(/[<>]/g, "").trim().slice(0, max);
  return clean || fallback;
}

function flag(value: unknown, fallback: boolean) {
  if (value === true || value === "true" || value === "1" || value === "on") return true;
  if (value === false || value === "false" || value === "0" || value === "off") return false;
  return fallback;
}

function media(value: unknown) {
  const clean = String(value ?? "").trim().slice(0, 300);
  if (!clean) return "";
  if (clean.startsWith("/uploads/") || clean.startsWith("/brand/")) return clean;
  if (/^https:\/\/[^\s<>]+$/.test(clean)) return clean;
  return "";
}

export function normalizePwa(raw: unknown): PwaConfig {
  const base = defaultPwa();
  const input = raw && typeof raw === "object" ? raw as Record<string, unknown> : {};
  const delay = Number(input.delaySeconds);
  const remind = Number(input.remindDays);
  return {
    enabled: flag(input.enabled, false),
    showBanner: flag(input.showBanner, true),
    android: flag(input.android, true),
    ios: flag(input.ios, true),
    desktop: flag(input.desktop, true),
    name: text(input.name, 40, base.name),
    description: text(input.description, 140, base.description),
    installText: text(input.installText, 32, base.installText),
    dismissText: text(input.dismissText, 32, base.dismissText),
    icon: media(input.icon),
    background: media(input.background),
    delaySeconds: Number.isFinite(delay) ? Math.min(60, Math.max(0, Math.round(delay))) : base.delaySeconds,
    remindDays: Number.isFinite(remind) ? Math.min(180, Math.max(0, Math.round(remind))) : base.remindDays,
    scope: input.scope === "home" ? "home" : "site",
    animate: flag(input.animate, true),
  };
}

export function readPwa(raw: string | undefined) {
  if (!raw) return defaultPwa();
  try {
    return normalizePwa(JSON.parse(raw));
  } catch {
    return defaultPwa();
  }
}

export type BannerMode = "hidden" | "ios-guide" | "native";

export function bannerDecision(input: {
  enabled: boolean;
  showBanner: boolean;
  android: boolean;
  ios: boolean;
  desktop: boolean;
  scope: "home" | "site";
  path: string;
  platform: "ios" | "android" | "desktop" | "other";
  installed: boolean;
  dismissed: boolean;
  hasInstallEvent: boolean;
  ready: boolean;
}): BannerMode {
  if (!input.ready || !input.enabled || !input.showBanner || input.installed || input.dismissed) return "hidden";
  if (input.scope === "home" && input.path !== "/") return "hidden";
  if (input.platform === "ios") return input.ios ? "ios-guide" : "hidden";
  if (input.platform === "android") return input.android && input.hasInstallEvent ? "native" : "hidden";
  if (input.platform === "desktop") return input.desktop && input.hasInstallEvent ? "native" : "hidden";
  return "hidden";
}

export function publicPwa(config: PwaConfig) {
  return {
    ...config,
    active: config.enabled && config.showBanner,
  };
}
