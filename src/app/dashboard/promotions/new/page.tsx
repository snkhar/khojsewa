import { redirect } from "next/navigation";
import { getI18n } from "@/server/current-user";
import { prisma } from "@/lib/prisma";
import { PostForm } from "@/components/post-form";

export default async function NewPromotionPage() {
  const { user, t } = await getI18n();
  if (!user) redirect("/login");
  const businesses = await prisma.business.findMany({ where: { ownerId: user.id, deletedAt: null }, select: { id: true, name: true } });
  return <div><h1 className="mb-4 text-3xl font-semibold">{t("dash.newPromotion")}</h1><PostForm businesses={businesses} /></div>;
}
