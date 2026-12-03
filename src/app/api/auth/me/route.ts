import { actorFrom, fail, ok } from "@/lib/http";
import { publicUser } from "@/server/account";

export async function GET(request: Request) {
  try {
    const user = await actorFrom(request);
    return ok({ user: user ? publicUser(user) : null });
  } catch (error) {
    return fail(error);
  }
}
