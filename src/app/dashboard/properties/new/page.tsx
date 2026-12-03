import { getI18n } from "@/server/current-user";
import { listPropertyCategories } from "@/server/catalog";
import { PropertyForm } from "@/components/property-form";
import { listingTerms } from "@/server/listing-term";

export default async function NewPropertyPage() {
  const { t } = await getI18n();
  const categories = await listPropertyCategories();
  const terms = await listingTerms();
  return (
    <div>
      <h1 className="mb-4 text-3xl font-semibold">{t("dash.newProperty")}</h1>
      <PropertyForm mode="create" categories={categories} durations={terms.durations} defaultDays={terms.defaultDays} serverNow={new Date().toISOString()} timeZone={terms.timezone} />
    </div>
  );
}
