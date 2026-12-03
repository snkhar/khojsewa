import Link from "next/link";
import { redirect } from "next/navigation";
import { getI18n } from "@/server/current-user";
import { listReports } from "@/server/reports";
import { prisma } from "@/lib/prisma";
import { ReportButtons } from "@/components/admin-widgets";
import { BulkCheck, BulkScope } from "@/components/bulk-actions";
import { StatusBadge } from "@/components/cards";
import { formatDate } from "@/lib/format";
import type { ReportStatus } from "@prisma/client";

const statuses: ReportStatus[] = ["OPEN", "REVIEWING", "RESOLVED", "DISMISSED"];

export default async function ReportsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const params = await searchParams;
  const status = statuses.includes(params.status as ReportStatus) ? params.status as ReportStatus : undefined;
  const { user, t, locale, settings } = await getI18n();
  if (!user?.permissions.includes("reports.manage")) redirect("/admin");
  const [items, counts] = await Promise.all([
    listReports(user, status),
    prisma.report.groupBy({ by: ["status"], _count: { _all: true } }),
  ]);
  const countOf = new Map(counts.map((row) => [row.status, row._count._all]));
  return (
    <div>
      <h1 className="text-3xl font-semibold">{t("admin.reports")}</h1>
      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {statuses.map((item) => (
          <Link key={item} href={item === status ? "/admin/reports" : `/admin/reports?status=${item}`} className="ks-card p-4">
            <p className="text-sm text-muted">{t(`status.${item}`)}</p>
            <p className="text-2xl font-semibold tabular-nums">{countOf.get(item) ?? 0}</p>
          </Link>
        ))}
      </div>
      <BulkScope
        kind="report"
        ids={items.map((item) => item.id)}
        actions={statuses.filter((item) => item !== "OPEN").map((item) => ({ id: item, label: t(`status.${item}`) }))}
      >
      <div className="mt-4 grid gap-3">
        {items.map((item) => (
          <article key={item.id} className="rounded-3xl border border-line bg-surface p-4 text-sm">
            <div className="flex items-center justify-between gap-2"><BulkCheck id={item.id} /><p className="min-w-0 flex-1 font-medium">{item.targetType} · {item.reason}</p><StatusBadge status={item.status} label={t(`status.${item.status}`)} /></div>
            <p className="text-muted">{item.reporter.name} · {formatDate(item.createdAt, locale, settings.timezone)}</p>
            {item.details && <p className="mt-1">{item.details}</p>}
            {item.targetType === "PROPERTY" && <Link className="mt-1 inline-block text-brand" href={`/admin/properties/${item.targetId}`}>{t("common.view")}</Link>}
            <div className="mt-2"><ReportButtons id={item.id} /></div>
          </article>
        ))}
        {!items.length && <p className="text-sm text-muted">{t("empty.results")}</p>}
      </div>
      </BulkScope>
    </div>
  );
}
