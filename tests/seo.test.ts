import { afterAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import { toSessionUser } from "@/server/access";
import { registerUser } from "@/server/account";
import { draftSeo, fillSeoTemplate, lowValueQuery, plainText, publishedSeo, saveSeoDraft, validateCanonical, validateDisallow } from "@/server/seo";

const stamp = Date.now();

async function session(email: string) {
  const user = await prisma.user.findUniqueOrThrow({
    where: { email },
    include: { role: { include: { permissions: { include: { permission: true } } } } },
  });
  return toSessionUser(user);
}

describe("seo settings", () => {
  afterAll(async () => {
    await prisma.seoSetting.deleteMany({ where: { kind: "draft" } });
  });

  it("keeps drafts off the live site and rejects unsafe values", async () => {
    expect(plainText("<b>Hi</b><script>", 20)).toBe("Hi");
    expect(fillSeoTemplate("{{property_title}} | {{location}} | {{site}}", { property_title: "House", location: "Baneshwor", site: "KhojSewa" })).toBe("House | Baneshwor | KhojSewa");
    expect(lowValueQuery({ category: "house-rent", cityId: "abc" })).toBe(false);
    expect(lowValueQuery({ q: "pool" })).toBe(true);
    expect(() => validateCanonical("javascript:alert(1)")).toThrow(AppError);
    expect(() => validateDisallow(["/"])).toThrow(AppError);
    const admin = await session("admin@khojsewa.local");
    const member = await registerUser({ name: "Seo User", email: `seo-${stamp}@example.com`, phone: "9801500001", password: "Secret123", confirmPassword: "Secret123" }, "en");
    await expect(saveSeoDraft(await session(member.user.email), { titleEn: "Hidden" })).rejects.toBeInstanceOf(AppError);
    await saveSeoDraft(admin, { titleEn: "<b>Draft title</b>", verification: "google-token" });
    expect((await draftSeo()).titleEn).toBe("Draft title");
    expect((await publishedSeo()).titleEn).toBe("");
    expect((await publishedSeo()).verification).toBe("");
  });
});
