import { notFound, redirect } from "next/navigation";
import { getI18n } from "@/server/current-user";
import { getProperty } from "@/server/properties";
import { listPropertyCategories } from "@/server/catalog";
import { PropertyForm } from "@/components/property-form";
import { listingTerms } from "@/server/listing-term";
import { ReviewActions } from "@/components/review-actions";
import { DeleteListingButton } from "@/components/listing-actions";

export default async function AdminPropertyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { user } = await getI18n();
  if (!user?.permissions.includes("properties.review")) redirect("/admin");
  const property = await getProperty(id, user);
  if (!property) notFound();
  const categories = await listPropertyCategories();
  const terms = await listingTerms();
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3"><ReviewActions endpoint={`/api/properties/${property.id}/review`} featured /><DeleteListingButton endpoint={`/api/properties/${property.id}`} redirectTo="/admin/properties" /></div>
      <PropertyForm mode="edit" categories={categories} initial={property} durations={terms.durations} defaultDays={terms.defaultDays} serverNow={new Date().toISOString()} timeZone={terms.timezone} bypassUnlock />
    </div>
  );
}
