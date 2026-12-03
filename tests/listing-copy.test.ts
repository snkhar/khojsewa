import { describe, expect, it } from "vitest";
import { detectCopyLocale, localizedCopy, sourceCopy } from "@/server/listing-copy";
import { loginWithGoogle } from "@/server/account";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";

describe("listing language copy", () => {
  it("keeps the original text and shows the translated copy for the selected language", () => {
    expect(detectCopyLocale("काठमाडौंमा घर")).toBe("ne");
    expect(detectCopyLocale("House in Kathmandu")).toBe("en");
    const copy = sourceCopy("ne", "काठमाडौंमा घर", "House in Kathmandu");
    expect(copy.ne).toBe("काठमाडौंमा घर");
    expect(localizedCopy("en", "काठमाडौंमा घर", copy.en, copy.ne)).toBe("House in Kathmandu");
    expect(localizedCopy("ne", "House in Kathmandu", "House in Kathmandu", null)).toBe("House in Kathmandu");
  });
});

describe("google account linking", () => {
  it("does not create a second user for an existing verified email", async () => {
    const email = `google-${Date.now()}@example.com`;
    const role = await prisma.role.findUniqueOrThrow({ where: { key: "user" } });
    const created = await prisma.user.create({
      data: {
        name: "Password User",
        email,
        passwordHash: "not-a-real-login",
        roleId: role.id,
        profile: { create: {} },
      },
    });
    const first = await loginWithGoogle({ sub: `sub-${created.id}`, email, name: "Password User" }, "en");
    const second = await loginWithGoogle({ sub: `sub-${created.id}`, email, name: "Password User" }, "en");
    expect(first.created).toBe(false);
    expect(second.created).toBe(false);
    expect(await prisma.user.count({ where: { email } })).toBe(1);
    await expect(loginWithGoogle({ sub: `other-${created.id}`, email, name: "Other" }, "en")).rejects.toBeInstanceOf(AppError);
  });
});
