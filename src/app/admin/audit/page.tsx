import { redirect } from "next/navigation";
import { getI18n } from "@/server/current-user";
import { prisma } from "@/lib/prisma";
import { formatDate } from "@/lib/format";

export default async function AuditPage() {
  const { user, t, locale, settings } = await getI18n();
  if (!user?.permissions.includes("audit.view")) redirect("/admin");
  const logs = await prisma.auditLog.findMany({ include: { actor: { select: { name: true } } }, orderBy: { createdAt: "desc" }, take: 100 });
  return (
    <div>
      <h1 className="text-3xl font-semibold">{t("admin.audit")}</h1>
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
      </div>
    </div>
  );
}
