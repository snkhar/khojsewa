import { prisma } from "@/lib/prisma";
import { ok, fail } from "@/lib/http";

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return ok({ ok: true });
  } catch (error) {
    return fail(error);
  }
}
