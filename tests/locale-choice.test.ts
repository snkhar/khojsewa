import { describe, expect, it } from "vitest";
import { chooseLocale } from "@/lib/locale-choice";
import { propertySlugFromUrl } from "../mobile/src/links";

describe("mobile locale and property links", () => {
  it("keeps the website cookie ahead of the app header", () => {
    expect(chooseLocale("ne", "en")).toBe("ne");
    expect(chooseLocale("en", "ne")).toBe("en");
    expect(chooseLocale(undefined, "en")).toBe("en");
    expect(chooseLocale(undefined, undefined)).toBe("ne");
    expect(chooseLocale("fr", "en", ["ne", "en"], "ne")).toBe("en");
  });

  it("accepts only the app property scheme", () => {
    expect(propertySlugFromUrl("khojsewa://property/demo-house-rent-lakeside")).toBe("demo-house-rent-lakeside");
    expect(propertySlugFromUrl("khojsewa://property/demo%20house")).toBe("demo house");
    expect(propertySlugFromUrl("https://khojsewa.example/property/demo-house")).toBeNull();
    expect(propertySlugFromUrl("khojsewa://other/demo-house")).toBeNull();
    expect(propertySlugFromUrl("")).toBeNull();
  });
});
