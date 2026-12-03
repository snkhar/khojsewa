import { notFound, redirect } from "next/navigation";
import { getI18n } from "@/server/current-user";
import { getBusiness } from "@/server/businesses";
import { listBusinessCategories } from "@/server/catalog";
import { BusinessForm } from "@/components/business-form";

export default async function EditBusinessPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { user, t } = await getI18n();
  if (!user) redirect("/login");
  const business = await getBusiness(id, user);
  if (!business || (business.ownerId !== user.id && !user.permissions.includes("businesses.review"))) notFound();
  const categories = await listBusinessCategories();
  return <div><h1 className="mb-4 text-3xl font-semibold">{t("common.edit")}</h1><BusinessForm categories={categories} initial={{ ...business, name: business.name }} /></div>;
}
