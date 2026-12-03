import { describe, expect, it } from "vitest";
import { bannerDecision, normalizePwa, publicPwa, readPwa } from "@/server/pwa";

describe("pwa settings", () => {
  it("keeps the master switch off by default and strips unsafe media", () => {
    const config = readPwa(undefined);
    expect(config.enabled).toBe(false);
    expect(publicPwa(config).active).toBe(false);
    const saved = normalizePwa({
      enabled: true,
      showBanner: false,
      name: "<b>Khoj</b>",
      icon: "javascript:alert(1)",
      background: "/uploads/banner.webp",
      delaySeconds: 90,
      remindDays: -4,
      scope: "home",
    });
    expect(saved.name).toBe("Khoj");
    expect(saved.icon).toBe("");
    expect(saved.background).toBe("/uploads/banner.webp");
    expect(saved.delaySeconds).toBe(60);
    expect(saved.remindDays).toBe(0);
    expect(saved.scope).toBe("home");
    expect(publicPwa({ ...saved, enabled: false, showBanner: true }).active).toBe(false);
  });

  it("hides the banner unless the platform and page are eligible", () => {
    const base = { enabled: true, showBanner: true, android: true, ios: true, desktop: true, scope: "site" as const, path: "/", installed: false, dismissed: false, hasInstallEvent: true, ready: true };
    expect(bannerDecision({ ...base, platform: "android" })).toBe("native");
    expect(bannerDecision({ ...base, platform: "ios", hasInstallEvent: false })).toBe("ios-guide");
    expect(bannerDecision({ ...base, platform: "ios", ios: false })).toBe("hidden");
    expect(bannerDecision({ ...base, platform: "desktop", desktop: false })).toBe("hidden");
    expect(bannerDecision({ ...base, platform: "other" })).toBe("hidden");
    expect(bannerDecision({ ...base, enabled: false, platform: "android" })).toBe("hidden");
    expect(bannerDecision({ ...base, showBanner: false, platform: "android" })).toBe("hidden");
    expect(bannerDecision({ ...base, installed: true, platform: "android" })).toBe("hidden");
    expect(bannerDecision({ ...base, dismissed: true, platform: "android" })).toBe("hidden");
    expect(bannerDecision({ ...base, scope: "home", path: "/rent", platform: "android" })).toBe("hidden");
    expect(bannerDecision({ ...base, scope: "home", path: "/", platform: "android" })).toBe("native");
    expect(bannerDecision({ ...base, platform: "android", hasInstallEvent: false })).toBe("hidden");
  });
});
