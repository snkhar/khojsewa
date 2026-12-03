import { fail, ok } from "@/lib/http";
import { getHomeData } from "@/server/home";
import { getPublicSettings } from "@/server/settings";

export async function GET(request: Request) {
  try {
    const locale = /(?:^|; )locale=en(?:;|$)/.test(request.headers.get("cookie") ?? "") ? "en" : "ne";
    const [home, settings] = await Promise.all([getHomeData(), getPublicSettings(locale)]);
    return ok({ home, settings });
  } catch (error) {
    return fail(error);
  }
}
