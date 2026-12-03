import { assertSameOrigin, fail, ok, requireActor } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { notificationWhere } from "@/server/notices";

export async function GET(request: Request) {
  try {
    const user = await requireActor(request);
    const url = new URL(request.url);
    const category = url.searchParams.get("category") || "";
    const page = Math.max(1, Number(url.searchParams.get("page")) || 1);
    const take = Math.min(50, Math.max(1, Number(url.searchParams.get("limit")) || 20));
    const where = notificationWhere(user.id, category);
    const [items, unread] = await Promise.all([
      prisma.notification.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * take, take }),
      prisma.notification.count({ where: { userId: user.id, readAt: null, dismissedAt: null } }),
    ]);
    return ok({ items, unread, page });
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const user = await requireActor(request);
    const raw = await request.json().catch(() => ({}));
    const id = raw && typeof raw.id === "string" ? raw.id : "";
    await prisma.notification.updateMany({
      where: { userId: user.id, readAt: null, dismissedAt: null, ...(id ? { id } : {}) },
      data: { readAt: new Date() },
    });
    return ok({ ok: true });
  } catch (error) {
    return fail(error);
  }
}

export async function DELETE(request: Request) {
  try {
    assertSameOrigin(request);
    const user = await requireActor(request);
    const raw = await request.json().catch(() => ({}));
    const id = raw && typeof raw.id === "string" ? raw.id : "";
    if (!id) return ok({ ok: false });
    await prisma.notification.updateMany({ where: { id, userId: user.id }, data: { dismissedAt: new Date(), readAt: new Date() } });
    return ok({ ok: true });
  } catch (error) {
    return fail(error);
  }
}
