import { fail, ok, requireActor } from "@/lib/http";
import { inquiryUnread } from "@/server/inquiries";
import { requireUser } from "@/server/access";

export async function GET(request: Request) {
  try {
    const user = requireUser(await requireActor(request));
    const [sent, received] = await Promise.all([inquiryUnread(user.id, "sent"), inquiryUnread(user.id, "received")]);
    return ok({ sent, received });
  } catch (error) {
    return fail(error);
  }
}
