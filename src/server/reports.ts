import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import { parseBody, reportSchema } from "@/lib/validators";
import type { SessionUser } from "@/lib/types";
import { requirePermission, requireUser } from "@/server/access";
import { audit } from "@/server/audit";
import type { ReportStatus } from "@prisma/client";

export async function createReport(actor: SessionUser, raw: unknown) {
  const user = requireUser(actor);
  const input = parseBody(reportSchema, raw);
  const existing = await prisma.report.findFirst({ where: { reporterId: user.id, targetType: input.targetType, targetId: input.targetId, status: "OPEN" } });
  if (existing) throw new AppError(409, "You already reported this", "CONFLICT");
  return prisma.report.create({
    data: { reporterId: user.id, targetType: input.targetType, targetId: input.targetId, reason: input.reason, details: input.details },
  });
}

export async function listReports(actor: SessionUser, status?: string) {
  requirePermission(actor, "reports.manage");
  return prisma.report.findMany({
    where: status ? { status: status as ReportStatus } : {},
    include: { reporter: { select: { name: true, email: true } } },
    orderBy: { createdAt: "desc" },
    take: 200,
  });
}

export async function updateReport(actor: SessionUser, id: string, status: ReportStatus) {
  const user = requirePermission(actor, "reports.manage");
  const row = await prisma.report.update({ where: { id }, data: { status } });
  await audit(user.id, "report.update", "report", id, { status });
  return row;
}
