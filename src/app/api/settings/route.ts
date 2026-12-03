import { actorFrom, assertSameOrigin, fail, ok, readJson, requireActor } from "@/lib/http";
import { getAllSettings, getPublicSettings, updateSettings } from "@/server/settings";
import { getLocale } from "@/server/current-user";
import { audit } from "@/server/audit";

export async function GET() {
  try {
    const locale = await getLocale();
    return ok({ settings: await getPublicSettings(locale) });
  } catch (error) {
    return fail(error);
  }
}

export async function PATCH(request: Request) {
  try {
    assertSameOrigin(request);
    const user = await requireActor(request);
    const body = (await readJson(request)) as Record<string, string>;
    const settings = await updateSettings(user, body);
    await audit(user.id, "settings.update", "platform_settings", "global", { keys: Object.keys(body) });
    return ok({ settings });
  } catch (error) {
    return fail(error);
  }
}

export async function PUT(request: Request) {
  try {
    const user = await actorFrom(request);
    if (!user?.permissions.includes("settings.manage")) return ok({ settings: null });
    return ok({ settings: await getAllSettings() });
  } catch (error) {
    return fail(error);
  }
}
