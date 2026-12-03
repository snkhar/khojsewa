import { AppError } from "@/lib/errors";
import { assertSameOrigin, fail, ok, readJson, requireActor } from "@/lib/http";
import { audit } from "@/server/audit";
import { builderState, cancelDraft, publishLayout, restorePrevious, saveDraft } from "@/server/builder";

async function manager(request: Request) {
  const user = await requireActor(request);
  if (!user.permissions.includes("settings.manage")) throw new AppError(403, "Forbidden", "FORBIDDEN");
  return user;
}

export async function GET(request: Request) {
  try {
    await manager(request);
    return ok(await builderState());
  } catch (error) {
    return fail(error);
  }
}

export async function PUT(request: Request) {
  try {
    assertSameOrigin(request);
    const user = await manager(request);
    const body = (await readJson(request)) as { layout?: unknown };
    const layout = await saveDraft(body.layout);
    await audit(user.id, "builder.draft", "platform_settings", "builder_draft", { sections: layout.sections.length });
    return ok({ layout });
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const user = await manager(request);
    const body = (await readJson(request)) as { action?: string; layout?: unknown };
    if (body.action === "publish") {
      const layout = await publishLayout(user.name, body.layout);
      await audit(user.id, "builder.publish", "platform_settings", "builder_published", { sections: layout.sections.length });
      return ok({ layout, state: await builderState() });
    }
    if (body.action === "restore") {
      const layout = await restorePrevious(user.name);
      await audit(user.id, "builder.restore", "platform_settings", "builder_published");
      return ok({ layout, state: await builderState() });
    }
    if (body.action === "cancel") {
      await cancelDraft();
      await audit(user.id, "builder.cancel", "platform_settings", "builder_draft");
      return ok({ state: await builderState() });
    }
    throw new AppError(422, "Unknown action", "VALIDATION");
  } catch (error) {
    return fail(error);
  }
}
