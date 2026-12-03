import { assertSameOrigin, authCookie, fail, ok, readJson, requireActor } from "@/lib/http";
import { changePassword, getAccount, updateAccount } from "@/server/account";

export async function GET(request: Request) {
  try {
    return ok({ account: await getAccount(await requireActor(request)) });
  } catch (error) {
    return fail(error);
  }
}

export async function PATCH(request: Request) {
  try {
    assertSameOrigin(request);
    return ok(await updateAccount(await requireActor(request), await readJson(request)));
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const result = await changePassword(await requireActor(request), await readJson(request));
    const response = ok(result);
    response.headers.set("Set-Cookie", authCookie(result.token));
    return response;
  } catch (error) {
    return fail(error);
  }
}
