import { redirect } from "next/navigation";
import { getI18n } from "@/server/current-user";
import { prisma } from "@/lib/prisma";
import { CategoryCreator } from "@/components/admin-widgets";

export default async function CategoriesPage() {
  const { user, t, locale } = await getI18n();
  if (!user?.permissions.includes("categories.manage")) redirect("/admin");
  const [properties, businesses] = await Promise.all([
    prisma.propertyCategory.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.businessCategory.findMany({ orderBy: { sortOrder: "asc" } }),
  ]);
  return (
    <div className="space-y-8">
      <section>
        <h1 className="text-3xl font-semibold">{t("admin.categories")}</h1>
        <div className="mt-4"><CategoryCreator kind="property" /></div>
        <ul className="mt-4 space-y-1 text-sm">{properties.map((item) => <li key={item.id}>{locale === "en" ? item.nameEn : item.nameNe} · {item.defaultType ?? t("common.all")} · {item.isActive ? t("admin.active") : t("status.SUSPENDED")}</li>)}</ul>
      </section>
      <section>
        <h2 className="text-xl font-semibold">{t("admin.businesses")}</h2>
        <div className="mt-4"><CategoryCreator kind="business" /></div>
        <ul className="mt-4 space-y-1 text-sm">{businesses.map((item) => <li key={item.id}>{locale === "en" ? item.nameEn : item.nameNe}</li>)}</ul>
      </section>
    </div>
  );
}
