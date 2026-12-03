import { assertSameOrigin, fail, ok, readJson } from "@/lib/http";
import { getAllSettings } from "@/server/settings";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const body = (await readJson(request)) as { locale?: string };
    const settings = await getAllSettings();
    const enabled = (settings.enabled_locales || "ne,en").split(",").map((item) => item.trim());
    const locale = body.locale && enabled.includes(body.locale) ? body.locale : settings.default_locale || "ne";
    const response = ok({ locale });
    response.headers.set("Set-Cookie", `locale=${locale}; Path=/; SameSite=Lax; Max-Age=31536000`);
    return response;
  } catch (error) {
    return fail(error);
  }
}
