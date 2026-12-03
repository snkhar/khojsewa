import { redirect } from "next/navigation";
import { getI18n } from "@/server/current-user";
import { prisma } from "@/lib/prisma";
import { LocationCreator } from "@/components/admin-widgets";
import { LocationChoices } from "@/components/location-admin";
import { listedLocationIds } from "@/server/catalog";
import { placeName } from "@/lib/format";

const rank = { province: 0, district: 1, city: 2 } as Record<string, number>;

export default async function LocationsPage() {
  const { user, t, locale } = await getI18n();
  if (!user?.permissions.includes("locations.manage")) redirect("/admin");
  const [locations, selected] = await Promise.all([
    prisma.location.findMany({ orderBy: { name: "asc" }, take: 1000 }),
    listedLocationIds(),
  ]);
  const ordered = [...locations].sort((a, b) => (rank[a.type] ?? 9) - (rank[b.type] ?? 9) || placeName(locale, a).localeCompare(placeName(locale, b)));
  return (
    <div>
      <h1 className="text-3xl font-semibold">{t("admin.locations")}</h1>
      <div className="mt-4"><LocationCreator parents={ordered.map((item) => ({ id: item.id, name: `${placeName(locale, item)} · ${item.type}` }))} /></div>
      <LocationChoices
        locations={ordered.map((item) => ({ id: item.id, parentId: item.parentId, name: placeName(locale, item), type: item.type }))}
        selected={selected}
      />
    </div>
  );
}
