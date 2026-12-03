import { redirect } from "next/navigation";
import { getI18n } from "@/server/current-user";
import { prisma } from "@/lib/prisma";
import { LocationCreator } from "@/components/admin-widgets";
import { placeName } from "@/lib/format";

export default async function LocationsPage() {
  const { user, t, locale } = await getI18n();
  if (!user?.permissions.includes("locations.manage")) redirect("/admin");
  const locations = await prisma.location.findMany({ orderBy: [{ type: "asc" }, { name: "asc" }], take: 300 });
  return (
    <div>
      <h1 className="text-3xl font-semibold">{t("admin.locations")}</h1>
      <div className="mt-4"><LocationCreator parents={locations.map((item) => ({ id: item.id, name: placeName(locale, item) }))} /></div>
      <ul className="mt-4 space-y-1 text-sm">{locations.map((item) => <li key={item.id}>{item.type} · {placeName(locale, item)}</li>)}</ul>
    </div>
  );
}
