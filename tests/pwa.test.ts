import { describe, expect, it } from "vitest";
import { normalizePwa, publicPwa, readPwa } from "@/server/pwa";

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
});
