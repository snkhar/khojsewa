import { getI18n } from "@/server/current-user";
import { listBusinessCategories } from "@/server/catalog";
import { BusinessForm } from "@/components/business-form";

export default async function NewBusinessPage() {
  const { t } = await getI18n();
  const categories = await listBusinessCategories();
  return <div><h1 className="mb-4 text-3xl font-semibold">{t("dash.newBusiness")}</h1><BusinessForm categories={categories} /></div>;
}
