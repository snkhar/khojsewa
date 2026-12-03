import { redirect } from "next/navigation";
import { getI18n } from "@/server/current-user";
import { prisma } from "@/lib/prisma";
import { formatDate } from "@/lib/format";
import { Pager } from "@/components/cards";

export default async function AuditPage({ searchParams }: { searchParams: Promise<{ q?: string; from?: string; to?: string; page?: string }> }) {
  const params = await searchParams;
  const { user, t, locale, settings } = await getI18n();
  if (!user?.permissions.includes("audit.view")) redirect("/admin");
  const q = (params.q || "").trim().slice(0, 80);
  const page = Math.max(1, Number(params.page) || 1);
  const take = 30;
  const where = {
    ...(q ? { OR: [{ action: { contains: q } }, { entityType: { contains: q } }, { actor: { name: { contains: q } } }] } : {}),
    ...(params.from || params.to ? { createdAt: { gte: params.from ? new Date(params.from) : undefined, lte: params.to ? new Date(`${params.to}T23:59:59`) : undefined } } : {}),
  };
  const [logs, total] = await Promise.all([
    prisma.auditLog.findMany({ where, include: { actor: { select: { name: true } } }, orderBy: { createdAt: "desc" }, skip: (page - 1) * take, take }),
    prisma.auditLog.count({ where }),
  ]);
  return (
    <div>
      <h1 className="text-3xl font-semibold">{t("admin.audit")}</h1>
      <p className="mt-1 text-sm text-muted">{t("admin.recordCount", { count: total })}</p>
      <form className="mt-4 flex flex-wrap gap-2" action="/admin/audit">
        <input name="q" defaultValue={q} placeholder={t("admin.auditSearch")} className="rounded-full border border-line bg-bg px-4 py-2 text-sm" />
        <input type="date" name="from" defaultValue={params.from || ""} className="rounded-full border border-line bg-bg px-3 py-2 text-sm" />
        <input type="date" name="to" defaultValue={params.to || ""} className="rounded-full border border-line bg-bg px-3 py-2 text-sm" />
        <button className="rounded-full bg-button px-4 py-2 text-sm text-button-text" type="submit">{t("common.search")}</button>
      </form>
      <div className="mt-4 overflow-auto">
        <table className="w-full text-left text-sm">
          <tbody>
            {logs.map((log) => (
              <tr key={log.id} className="border-b border-line">
                <td className="py-2 pr-3">{formatDate(log.createdAt, locale, settings.timezone)}</td>
                <td className="py-2 pr-3">{log.actor?.name ?? "—"}</td>
                <td className="py-2 pr-3">{log.action}</td>
                <td className="py-2">{log.entityType}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!logs.length && <p className="py-6 text-sm text-muted">{t("empty.results")}</p>}
      </div>
      <Pager page={page} pageCount={Math.max(1, Math.ceil(total / take))} path="/admin/audit" params={{ q, from: params.from, to: params.to }} />
    </div>
  );
}
