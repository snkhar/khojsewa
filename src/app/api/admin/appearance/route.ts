import { AppError } from "@/lib/errors";
import { assertSameOrigin, fail, ok, readJson, requireActor } from "@/lib/http";
import { sanitizeAppearance } from "@/lib/theme";
import { audit } from "@/server/audit";
import { getAllSettings, updateSettings } from "@/server/settings";

export async function GET(request: Request) {
  try {
    const user = await requireActor(request);
    if (!user.permissions.includes("settings.manage")) throw new AppError(403, "Forbidden", "FORBIDDEN");
    return ok({ settings: await getAllSettings() });
  } catch (error) {
    return fail(error);
  }
}

export async function PUT(request: Request) {
  try {
    assertSameOrigin(request);
    const user = await requireActor(request);
    const body = sanitizeAppearance((await readJson(request)) as Record<string, string>);
    const settings = await updateSettings(user, body);
    await audit(user.id, "settings.update", "platform_settings", "appearance", { keys: Object.keys(body) });
    return ok({ settings });
  } catch (error) {
    return fail(error);
  }
}
