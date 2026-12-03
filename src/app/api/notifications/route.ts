import { assertSameOrigin, fail, ok, requireActor } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { notificationWhere } from "@/server/notices";
import { presentNotice } from "@/server/notice-text";

export async function GET(request: Request) {
  try {
    const user = await requireActor(request);
    const url = new URL(request.url);
    const category = url.searchParams.get("category") || "";
    const box = url.searchParams.get("box") || "";
    const q = (url.searchParams.get("q") || "").trim().slice(0, 80);
    const locale = url.searchParams.get("locale") === "en" ? "en" : url.searchParams.get("locale") === "ne" ? "ne" : user.locale === "en" ? "en" : "ne";
    const page = Math.max(1, Number(url.searchParams.get("page")) || 1);
    const take = Math.min(50, Math.max(1, Number(url.searchParams.get("limit")) || 20));
    const where = notificationWhere(user.id, category, box, q);
    const [rows, unread, total] = await Promise.all([
      prisma.notification.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * take, take }),
      prisma.notification.count({ where: { userId: user.id, readAt: null, dismissedAt: null } }),
      prisma.notification.count({ where }),
    ]);
    const items = rows.map((row) => ({ ...row, ...presentNotice(row, locale) }));
    return ok({ items, unread, total, page });
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const user = await requireActor(request);
    const raw = await request.json().catch(() => ({}));
    const ids = collectIds(raw);
    await prisma.notification.updateMany({
      where: { userId: user.id, readAt: null, dismissedAt: null, ...(ids ? { id: { in: ids } } : {}) },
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
    const scope = raw && raw.scope === "old" ? "old" : raw && raw.scope === "read" ? "read" : "";
    if (id) {
      await prisma.notification.updateMany({ where: { id, userId: user.id }, data: { dismissedAt: new Date(), readAt: new Date() } });
      return ok({ ok: true });
    }
    if (!scope) return ok({ ok: false });
    const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const result = await prisma.notification.updateMany({
      where: { userId: user.id, dismissedAt: null, readAt: scope === "old" ? { lt: cutoff } : { not: null } },
      data: { dismissedAt: new Date() },
    });
    return ok({ ok: true, count: result.count });
  } catch (error) {
    return fail(error);
  }
}

function collectIds(raw: unknown) {
  const body = raw && typeof raw === "object" ? raw as { id?: unknown; ids?: unknown } : {};
  const fromList = Array.isArray(body.ids) ? body.ids : [];
  const single = typeof body.id === "string" ? [body.id] : [];
  const ids = [...new Set([...single, ...fromList].filter((id): id is string => typeof id === "string" && /^[a-z0-9]{8,40}$/i.test(id)))];
  return ids.length ? ids.slice(0, 50) : null;
}
