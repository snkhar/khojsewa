import { getI18n } from "@/server/current-user";
import { listPropertyCategories } from "@/server/catalog";
import { PropertyForm } from "@/components/property-form";
import { listingTerms } from "@/server/listing-term";
import { durationUnlocks } from "@/server/listing-unlock";

export default async function NewPropertyPage() {
  const { user, t } = await getI18n();
  const categories = await listPropertyCategories();
  const terms = await listingTerms();
  const unlocks = user ? await durationUnlocks(user.id) : [];
  return (
    <div>
      <h1 className="mb-4 text-3xl font-semibold">{t("dash.newProperty")}</h1>
      <PropertyForm mode="create" categories={categories} durations={terms.durations} defaultDays={terms.defaultDays} serverNow={new Date().toISOString()} timeZone={terms.timezone} unlocks={unlocks} />
    </div>
  );
}
