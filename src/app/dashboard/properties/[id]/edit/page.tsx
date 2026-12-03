import { notFound, redirect } from "next/navigation";
import { getI18n } from "@/server/current-user";
import { getProperty } from "@/server/properties";
import { listPropertyCategories } from "@/server/catalog";
import { PropertyForm } from "@/components/property-form";
import { listingTerms } from "@/server/listing-term";
import { durationUnlocks } from "@/server/listing-unlock";

export default async function EditPropertyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { user, t } = await getI18n();
  if (!user) redirect("/login");
  const property = await getProperty(id, user);
  if (!property || (property.ownerId !== user.id && !user.permissions.includes("properties.review"))) notFound();
  const categories = await listPropertyCategories();
  const terms = await listingTerms();
  return (
    <div>
      <h1 className="mb-4 text-3xl font-semibold">{t("common.edit")}</h1>
      <PropertyForm mode="edit" categories={categories} initial={property} durations={terms.durations} defaultDays={terms.defaultDays} serverNow={new Date().toISOString()} timeZone={terms.timezone} unlocks={await durationUnlocks(user.id)} bypassUnlock={user.permissions.includes("properties.review")} />
    </div>
  );
}
