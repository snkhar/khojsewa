import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getI18n } from "@/server/current-user";
import { getBusiness } from "@/server/businesses";
import { listPosts } from "@/server/posts";
import { categoryName, placeName } from "@/lib/format";
import { PostCard } from "@/components/cards";
import { ReportBox } from "@/components/listing-actions";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const { user } = await getI18n();
  const business = await getBusiness(slug, user);
  if (!business) return {};
  return { title: business.name, description: business.description.slice(0, 160), openGraph: { images: business.coverUrl ? [business.coverUrl] : undefined } };
}

export default async function BusinessPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { t, locale, user } = await getI18n();
  const business = await getBusiness(slug, user, true);
  if (!business) notFound();
  const posts = business.status === "APPROVED" ? await listPosts({ businessId: business.id, pageSize: 12 }) : { items: [] };
  return (
    <article className="mx-auto max-w-6xl px-4 py-8">
      <div className="overflow-hidden rounded-3xl border border-line bg-surface">
        <div className="h-56 bg-chip">{business.coverUrl && <img src={business.coverUrl} alt="" className="h-full w-full object-cover" />}</div>
        <div className="space-y-3 p-6">
          <div className="flex items-center gap-3">
            {business.logoUrl && <img src={business.logoUrl} alt="" className="h-16 w-16 rounded-2xl object-cover" />}
            <div>
              <p className="text-sm text-muted">{categoryName(locale, business.category)}</p>
              <h1 className="text-3xl font-semibold">{business.name}</h1>
              <p className="text-sm text-muted">{placeName(locale, business.city)}</p>
            </div>
          </div>
          {business.isSponsored && <span className="inline-flex rounded-full bg-sponsored px-3 py-1 text-xs text-sponsored-ink">{t("card.sponsored")}</span>}
          <p className="whitespace-pre-wrap leading-7">{business.description}</p>
          {business.openingHours && <p className="text-sm"><span className="text-muted">{t("form.hours")}: </span>{business.openingHours}</p>}
          <div className="flex flex-wrap gap-3 text-sm">
            {business.phone && <a className="text-brand" href={`tel:${business.phone}`}>{business.phone}</a>}
            {business.whatsapp && <a className="text-brand" href={`https://wa.me/${business.whatsapp.replace(/\D/g, "")}`}>WhatsApp</a>}
            {business.website && <a className="text-brand" href={business.website}>{t("form.website")}</a>}
            {business.facebook && <a className="text-brand" href={business.facebook}>Facebook</a>}
            {business.instagram && <a className="text-brand" href={business.instagram}>Instagram</a>}
          </div>
          {business.address && <p className="text-sm">{business.address}</p>}
          {business.latitude != null && business.longitude != null && (
            <iframe title={business.name} className="h-64 w-full rounded-3xl border border-line" src={`https://www.openstreetmap.org/export/embed.html?bbox=${business.longitude - 0.02}%2C${business.latitude - 0.02}%2C${business.longitude + 0.02}%2C${business.latitude + 0.02}&layer=mapnik&marker=${business.latitude}%2C${business.longitude}`} />
          )}
          {user && <ReportBox targetType="BUSINESS" targetId={business.id} />}
        </div>
      </div>
      <h2 className="mt-8 text-2xl font-semibold">{t("section.offers")}</h2>
      <div className="mt-4 grid gap-4 md:grid-cols-3">
        {posts.items.map((item) => <PostCard key={item.id} item={item} locale={locale} sponsored={t("card.sponsored")} typeLabel={t(`type.${item.type}`)} />)}
      </div>
    </article>
  );
}
