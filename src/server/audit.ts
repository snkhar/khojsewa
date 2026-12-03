import { prisma } from "@/lib/prisma";

export async function audit(actorId: string | null, action: string, entityType: string, entityId?: string | null, metadata?: unknown) {
  await prisma.auditLog.create({
    data: {
      actorId,
      action,
      entityType,
      entityId: entityId ?? null,
      metadata: metadata == null ? null : JSON.stringify(metadata).slice(0, 8000),
    },
  });
}
