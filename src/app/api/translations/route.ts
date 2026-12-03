import { assertSameOrigin, fail, ok, readJson, requireActor } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/server/access";
import { dictionaryKeys } from "@/i18n/dictionaries";
import { audit } from "@/server/audit";

export async function GET(request: Request) {
  try {
    const actor = requirePermission(await requireActor(request), "languages.manage");
    const locale = new URL(request.url).searchParams.get("locale") || actor.locale;
    const rows = await prisma.translation.findMany({ where: { locale } });
    return ok({ keys: dictionaryKeys, overrides: Object.fromEntries(rows.map((row) => [row.key, row.value])) });
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const actor = requirePermission(await requireActor(request), "languages.manage");
    const body = (await readJson(request)) as { locale?: string; key?: string; value?: string };
    if (!body.locale || !body.key || !dictionaryKeys.includes(body.key)) return ok({ ok: false });
    const value = (body.value || "").slice(0, 2000);
    if (!value) await prisma.translation.deleteMany({ where: { locale: body.locale, key: body.key } });
    else {
      await prisma.translation.upsert({
        where: { locale_key: { locale: body.locale, key: body.key } },
        update: { value },
        create: { locale: body.locale, key: body.key, value },
      });
    }
    await audit(actor.id, "translation.update", "translation", body.key, { locale: body.locale });
    return ok({ ok: true });
  } catch (error) {
    return fail(error);
  }
}
