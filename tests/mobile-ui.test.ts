import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { authProblem, changePasswordProblem, pairProblem, passwordStrong, propertyProblem } from "../mobile/src/checks";
import { roleLabel, statusLabel } from "../mobile/src/labels";
import { apiConfigMessage, resolveApiBase } from "../mobile/src/api-base";
import { propertySlugFromUrl, routeAfterHardwareBack } from "../mobile/src/links";
import { activeFilters, businessListPath, mediaUrl, propertyListPath, resetToken, suggestPath } from "../mobile/src/query";

describe("mobile search queries", () => {
  it("builds a property search from supported filters and keeps the page", () => {
    const path = propertyListPath({
      q: " lakeside ",
      listingType: "RENT",
      category: "house",
      cityId: "city1",
      min: "1000",
      max: "5000",
      beds: "2",
      furnished: "FURNISHED",
      parking: true,
      featured: true,
      sort: "price_asc",
      page: 2,
    });
    expect(path).toContain("/api/properties?");
    expect(path).toContain("q=lakeside");
    expect(path).toContain("listingType=RENT");
    expect(path).toContain("category=house");
    expect(path).toContain("beds=2");
    expect(path).toContain("furnished=FURNISHED");
    expect(path).toContain("parking=1");
    expect(path).toContain("sort=price_asc");
    expect(path).toContain("page=2");
    expect(activeFilters({ q: "a", cityId: "c", sort: "oldest", parking: true })).toEqual(["q", "city", "parking", "sort"]);
  });

  it("does not send a price sort until rent or buy is selected", () => {
    expect(propertyListPath({ sort: "price_desc" })).toBe("/api/properties");
    expect(propertyListPath({ sort: "newest", page: 1 })).toBe("/api/properties");
  });

  it("limits business sorting to the sorts the API implements", () => {
    expect(businessListPath({ q: "cafe", sort: "popular", page: 3 })).toContain("sort=popular");
    expect(businessListPath({ sort: "price_asc" })).toBe("/api/businesses");
    expect(suggestPath("  ka ")).toBe("/api/search/suggest?q=ka");
  });

  it("resolves media and reset tokens without inventing a host", () => {
    expect(mediaUrl("/uploads/a.jpg", "http://localhost:3000/")).toBe("http://localhost:3000/uploads/a.jpg");
    expect(mediaUrl("https://cdn.example/a.jpg", "http://localhost:3000")).toBe("https://cdn.example/a.jpg");
    expect(resetToken("prefix abcdef0123456789abcdef0123456789abcdef0123456789abcdef0123456789 tail")).toHaveLength(64);
  });
});

describe("mobile release API address", () => {
  it("keeps the local development address and refuses it in a release build", () => {
    expect(resolveApiBase({ dev: true, platform: "android", configured: "" })).toEqual({ ok: true, base: "http://10.0.2.2:3000" });
    expect(resolveApiBase({ dev: true, platform: "ios", saved: "http://192.168.1.10:3000" })).toEqual({ ok: true, base: "http://192.168.1.10:3000" });
    expect(resolveApiBase({ dev: false, platform: "android" })).toEqual({ ok: false, code: "MISSING_PRODUCTION_API" });
    expect(resolveApiBase({ dev: false, platform: "ios", configured: "http://localhost:3000", saved: "http://10.0.2.2:3000" })).toEqual({ ok: false, code: "INSECURE_PRODUCTION_API" });
    expect(resolveApiBase({ dev: false, platform: "android", configured: "https://example.com/" })).toEqual({ ok: true, base: "https://example.com" });
    expect(apiConfigMessage("MISSING_PRODUCTION_API", "ne")).toContain("EXPO_PUBLIC_API_URL");
  });
});

describe("mobile property links", () => {
  it("opens a property slug and ignores a missing or empty one", () => {
    expect(propertySlugFromUrl("khojsewa://property/demo-house")).toBe("demo-house");
    expect(propertySlugFromUrl("khojsewa://property/")).toBeNull();
    expect(propertySlugFromUrl("khojsewa://property")).toBeNull();
    expect(propertySlugFromUrl(null)).toBeNull();
    expect(routeAfterHardwareBack(null)).toBe("exit");
    expect(routeAfterHardwareBack("thread")).toBe("inquiries");
    expect(routeAfterHardwareBack("detail")).toBe("clear");
  });
});

describe("mobile labels and form checks", () => {
  it("translates known statuses and leaves unknown text unchanged", () => {
    expect(statusLabel("APPROVED", "ne")).toBe("स्वीकृत");
    expect(statusLabel("APPROVED", "en")).toBe("Approved");
    expect(statusLabel("CUSTOM", "en")).toBe("CUSTOM");
    expect(roleLabel("USER", "ne")).toBe("प्रयोगकर्ता");
    expect(roleLabel("OWNER", "en")).toBe("OWNER");
  });

  it("matches the existing account and listing validation", () => {
    expect(authProblem({ mode: "login", name: "", email: "user@khojsewa.local", phone: "", password: "secret" })).toBeNull();
    expect(authProblem({ mode: "register", name: "A", email: "bad", phone: "12", password: "short" })).toBe("name");
    expect(passwordStrong("Secret12")).toBe(true);
    expect(changePasswordProblem("", "Secret12")).toBe("password");
    expect(pairProblem("Secret12", "Secret13")).toBe("mismatch");
    expect(propertyProblem({ title: "House", description: "short", price: "0", ownerName: "Ram", contactPhone: "9800000000", categoryId: "cat" })).toBe("description");
  });
});

describe("mobile branding assets", () => {
  function pngSize(file: string) {
    const bytes = readFileSync(file);
    return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
  }

  it("keeps square icons and the existing release identity", () => {
    for (const name of ["icon.png", "android-icon-foreground.png", "android-icon-background.png", "android-icon-monochrome.png", "splash-icon.png"]) {
      expect(pngSize(`mobile/assets/${name}`)).toEqual({ width: 1024, height: 1024 });
    }
    expect(pngSize("mobile/assets/favicon.png")).toEqual({ width: 48, height: 48 });
    const app = JSON.parse(readFileSync("mobile/app.json", "utf8")).expo;
    expect(app.name).toBe("KhojSewa");
    expect(app.description).toBe("Find Properties, Businesses & Local Services in Nepal.");
    expect(app.description.length).toBeLessThanOrEqual(80);
    expect(app.scheme).toBe("khojsewa");
    expect(app.version).toBe("1.0.0");
    expect(app.android.package).toBe("com.khojsewa.app");
    expect(app.android.versionCode).toBe(1);
    expect(app.android.adaptiveIcon.backgroundColor).toBe("#1f8a7b");
    expect(app.ios.bundleIdentifier).toBe("com.khojsewa.app");
    expect(app.ios.buildNumber).toBe("1");
    const eas = JSON.parse(readFileSync("mobile/eas.json", "utf8"));
    expect(eas.build.preview.android.buildType).toBe("apk");
    expect(eas.build.production.autoIncrement).toBe(false);
  });
});
