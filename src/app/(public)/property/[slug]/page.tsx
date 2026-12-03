import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getI18n } from "@/server/current-user";
import { favoriteIds, getProperty, listProperties } from "@/server/properties";
import { categoryName, formatDate, formatMoney, placeName } from "@/lib/format";
import { Gallery } from "@/components/gallery";
import { PropertyCard } from "@/components/cards";
import { FavoriteButton, ReportBox, ShareButton } from "@/components/listing-actions";
import { DetailTabs, OwnerActions, PropertyDescription, PropertyShareLinks, RecentProperties } from "@/components/property-story";
import { MapView } from "@/components/map-view";
import { UserAvatar } from "@/components/user-avatar";
import { prisma } from "@/lib/prisma";
import { livePropertyWhere } from "@/server/listing-term";
import { breadcrumbJson, propertySeoMetadata, publishedSeo, siteOrigin } from "@/server/seo";
import { siteUrl } from "@/lib/site-url";

function siteBase() {
  return siteUrl();
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const property = await getProperty(slug, (await getI18n()).user);
  if (!property) notFound();
  const { locale } = await getI18n();
  return propertySeoMetadata(property, locale);
}

export default async function PropertyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { t, locale, user, settings } = await getI18n();
  const property = await getProperty(slug, user, true);
  if (!property) notFound();
  const savedIds = new Set(user ? await favoriteIds(user.id) : []);
  const purposePath = property.listingType === "RENT" ? "/rent" : "/buy";
  const purposeLabel = property.listingType === "RENT" ? t("nav.rent") : t("card.sale");
  const placeParts = [property.areaName, placeName(locale, property.city), placeName(locale, property.district), placeName(locale, property.province)].filter(Boolean);
  const place = placeParts.filter((part, index) => part !== placeParts[index - 1]).join(", ");
  const price = formatMoney(property.price, property.currency, locale);
  const posted = formatDate(property.approvedAt || property.createdAt, locale, settings.timezone);
  const statusKey = !property.live && property.status === "APPROVED" ? "EXPIRED" : property.status || "";
  const photos = property.images;
  const street = property.address && property.address !== property.areaName ? property.address : "";
  const showMap = property.latitude != null && property.longitude != null;
  const specs = [
    [t("property.ref"), property.slug],
    [t("form.category"), categoryName(locale, property.category)],
    [t("search.purpose"), purposeLabel],
    [property.category.slug === "room-rent" ? t("form.rooms") : t("form.bedrooms"), property.bedrooms],
    [property.category.slug === "room-rent" ? t("form.bathroomType") : t("form.bathrooms"), property.category.slug === "room-rent" ? (property.bathroomType === "ATTACHED" ? t("form.bathAttached") : property.bathroomType === "COMMON" ? t("form.bathCommon") : "") : property.bathrooms],
    [t("form.kitchens"), property.kitchens],
    [property.category.slug === "room-rent" ? t("form.roomSize") : t("form.size"), property.size],
    [t("form.floor"), property.floorNumber],
    [t("form.totalFloors"), property.totalFloors],
    [t("form.furnished"), property.furnished !== "NOT_APPLICABLE" ? t(`furnished.${property.furnished}`) : ""],
    [t("form.parking"), property.parking ? t("common.yes") : ""],
    [t("form.available"), property.availableFrom ? formatDate(property.availableFrom, locale, settings.timezone) : ""],
    [t("form.negotiable"), property.negotiable ? t("common.yes") : ""],
  ].filter((row) => row[1] != null && row[1] !== "");
  const features = [
    property.parking ? t("card.parking") : "",
    property.furnished !== "NOT_APPLICABLE" ? t(`furnished.${property.furnished}`) : "",
    property.negotiable ? t("form.negotiable") : "",
  ].filter(Boolean);
  const similar = await related(property.category.slug, property.listingType, property.city?.id, property.id);
  const ownerListings = await prisma.property.count({ where: { ...(await livePropertyWhere()), ownerId: property.ownerId } });
  const strip = [
    [t("form.category"), categoryName(locale, property.category)],
    property.bedrooms != null ? [property.category.slug === "room-rent" ? t("form.rooms") : t("form.bedrooms"), String(property.bedrooms)] : null,
    property.category.slug === "room-rent" && property.bathroomType ? [t("form.bathroomType"), property.bathroomType === "ATTACHED" ? t("form.bathAttached") : t("form.bathCommon")] : property.bathrooms != null ? [t("form.bathrooms"), String(property.bathrooms)] : null,
    property.size ? [property.category.slug === "room-rent" ? t("form.roomSize") : t("form.size"), property.size] : null,
    property.parking ? [t("card.parking"), t("common.yes")] : null,
    property.floorNumber != null ? [t("form.floor"), property.totalFloors ? `${property.floorNumber}/${property.totalFloors}` : String(property.floorNumber)] : null,
  ].filter((item): item is [string, string] => Boolean(item));
  const tabs = [
    { id: "overview", label: t("property.overview") },
    features.length ? { id: "features", label: t("property.amenitiesTab") } : null,
    place ? { id: "location", label: t("property.map") } : null,
    showMap ? { id: "map", label: t("property.mapTab") } : null,
    similar.length ? { id: "similar", label: t("section.similar") } : null,
  ].filter((item): item is { id: string; label: string } => Boolean(item));
  const moreHref = `${purposePath}?category=${encodeURIComponent(property.category.slug)}${property.city?.id ? `&cityId=${encodeURIComponent(property.city.id)}` : ""}`;
  const loginHref = `/login?next=${encodeURIComponent(`/property/${property.slug}`)}`;
  const seo = await publishedSeo();
  const origin = siteOrigin(seo);
  const crumbs = breadcrumbJson([
    { name: t("nav.home"), url: origin },
    { name: purposeLabel, url: `${origin}${purposePath}` },
    { name: property.title, url: `${origin}/property/${property.slug}` },
  ]);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "RealEstateListing",
    name: property.title,
    description: property.description,
    url: `${siteBase()}/property/${property.slug}`,
    image: property.coverUrl ? [property.coverUrl.startsWith("http") ? property.coverUrl : `${siteBase()}${property.coverUrl}`] : undefined,
    address: {
      "@type": "PostalAddress",
      addressLocality: placeName(locale, property.city) || undefined,
      addressRegion: placeName(locale, property.district) || undefined,
      addressCountry: "NP",
    },
    geo: showMap ? { "@type": "GeoCoordinates", latitude: property.latitude, longitude: property.longitude } : undefined,
    offers: property.live ? { "@type": "Offer", price: property.price, priceCurrency: property.currency } : undefined,
  };
  const rentBadge = property.listingType === "RENT";
  return (
    <article className="ks-detail px-4 py-5 pb-36 lg:px-6 lg:pb-12">
      {seo.schemaListing && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />}
      {seo.schemaBreadcrumb && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(crumbs).replace(/</g, "\\u003c") }} />}
      <div className="mx-auto w-full max-w-[1240px]">
        <nav aria-label="Breadcrumb" className="flex min-w-0 flex-wrap items-center gap-2 text-sm text-muted">
          <Link href="/" className="hover:text-link">{t("nav.home")}</Link>
          <span>/</span>
          <Link href="/properties" className="hover:text-link">{t("page.properties")}</Link>
          <span>/</span>
          <a href={purposePath} className="hover:text-link">{purposeLabel}</a>
          <span>/</span>
          <span className="max-w-full truncate">{property.title}</span>
        </nav>
        <div className="mt-4 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="min-w-0">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap gap-2 text-xs font-semibold">
                  <span className={`rounded-full px-2.5 py-1 ${rentBadge ? "bg-brand text-on-brand" : "bg-accent text-sponsored-ink"}`}>{rentBadge ? t("card.rent") : t("card.sale")}</span>
                  {property.isSponsored && <span className="rounded-full bg-sponsored px-2.5 py-1 text-sponsored-ink">{t("card.sponsored")}</span>}
                  {property.isFeatured && <span className="rounded-full border border-line px-2.5 py-1">{t("property.featured")}</span>}
                </div>
                <h1 className="mt-3 text-3xl font-semibold leading-tight">{property.title}</h1>
                {place && <p className="mt-2 text-sm text-muted">⌖ {place}</p>}
              </div>
              <div className="flex shrink-0 gap-2">
                <FavoriteButton propertyId={property.id} saved={savedIds.has(property.id)} signedIn={Boolean(user)} compact tone="glass" />
                <ShareButton path={`/property/${property.slug}`} />
              </div>
            </div>
            <div className="mt-4">
              <Gallery images={photos} title={place ? `${property.title}, ${place}` : property.title} layout="property" viewAll={t("property.viewPhotos")} closeLabel={t("common.close")} emptyLabel={t("property.noPhoto")} badge={rentBadge ? t("card.rent") : t("card.sale")} badgeClass={rentBadge ? "bg-brand text-on-brand" : "bg-accent text-sponsored-ink"} />
            </div>
            {strip.length > 0 && (
              <dl className="ks-glass ks-strip mt-4">
                {strip.map(([label, value]) => (
                  <div key={label}>
                    <dd className="font-semibold">{value}</dd>
                    <dt className="text-xs text-muted">{label}</dt>
                  </div>
                ))}
              </dl>
            )}
            {!property.live && <p className="ks-glass mt-4 px-4 py-3 text-sm">{t("property.unavailable")} {statusKey ? t(`status.${statusKey}`) : ""}</p>}
            <div className="mt-4"><DetailTabs items={tabs} /></div>
            <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1.15fr)_minmax(240px,0.85fr)]">
              <div className="grid gap-4">
                <section id="overview" className="ks-glass p-5">
                  <h2 className="text-lg font-semibold">{t("property.descriptionTitle")}</h2>
                  <div className="mt-3 text-sm text-ink"><PropertyDescription text={property.description} more={t("property.more")} less={t("property.less")} /></div>
                </section>
                {features.length > 0 && (
                  <section id="features" className="ks-glass p-5">
                    <h2 className="text-lg font-semibold">{t("property.amenitiesTab")}</h2>
                    <ul className="mt-3 flex flex-wrap gap-2 text-sm">
                      {features.map((feature) => <li key={feature} className="rounded-full border border-line px-3 py-1">{feature}</li>)}
                    </ul>
                  </section>
                )}
              </div>
              {(place || showMap) && (
                <section id="location" className="ks-glass p-4">
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="font-semibold">{t("property.map")}</h2>
                    {showMap && <a className="text-sm text-link" href={`https://www.openstreetmap.org/?mlat=${property.latitude}&mlon=${property.longitude}#map=15/${property.latitude}/${property.longitude}`}>{t("cta.openMap")}</a>}
                  </div>
                  {place && <p className="mt-1 text-sm text-muted">{place}</p>}
                  <p className="mt-1 text-xs text-muted">{property.exactLocation ? t("property.exact") : t("property.approx")}</p>
                  {street && <p className="mt-2 text-sm">{street}</p>}
                  {showMap && <div id="map" className="mt-3"><MapView className="h-56" points={[{ lat: property.latitude as number, lng: property.longitude as number, label: property.title, href: `/property/${property.slug}`, price, place }]} viewLabel={t("card.viewDetails")} /></div>}
                </section>
              )}
            </div>
          </div>
          <aside className="grid gap-4 lg:sticky lg:top-24">
            <div>
              <p className="ks-price">{price}{rentBadge ? <span className="ml-1 text-base font-medium text-muted">{t("price.perMonth")}</span> : null}</p>
              <p className="mt-2 text-xs text-muted">{posted ? t("property.posted", { date: posted }) : ""} · {t("property.ref")}: {property.slug}</p>
            </div>
            <div className="ks-glass p-4">
              <div className="flex items-center gap-3">
                <UserAvatar name={property.ownerPublic.name} url={property.ownerPublic.avatarUrl} size={56} />
                <div>
                  <p className="font-semibold">{property.ownerPublic.name}</p>
                  <p className="text-sm text-muted">{t("property.ownerRole")}</p>
                  {ownerListings > 0 && <p className="text-xs text-muted">{t("property.listingCount", { count: ownerListings })}</p>}
                </div>
              </div>
              <p className="mt-3 text-xs text-muted">{t("property.memberSince", { date: formatDate(property.ownerPublic.memberSince, locale, settings.timezone) })}</p>
              <OwnerActions live={property.live} phone={property.contactPhone} whatsapp={property.whatsapp} ownerName={property.ownerName} signedIn={Boolean(user)} canContact={property.canContact} loginHref={loginHref} contactLabel={t("property.contactOwner")} inquireLabel={t("cta.inquire")} propertyId={property.id} profile={user ? { name: user.name, email: user.email, phone: user.phone || "" } : undefined} />
              <div className="mt-4"><PropertyShareLinks path={`/property/${property.slug}`} label={t("property.shareThis")} copiedLabel={t("share.copied")} /></div>
            </div>
            <div className="ks-glass p-4">
              <h2 className="font-semibold">{t("property.details")}</h2>
              <dl className="mt-3 space-y-2 text-sm">
                {specs.map(([label, value]) => (
                  <div key={String(label)} className="flex justify-between gap-3 border-t border-line pt-2">
                    <dt className="text-muted">{label}</dt>
                    <dd className="text-right font-medium">{value}</dd>
                  </div>
                ))}
              </dl>
              {property.live && <p className="mt-3 text-sm text-link">{t("property.availableNow")}</p>}
            </div>
            {user && <ReportBox targetType="PROPERTY" targetId={property.id} />}
          </aside>
        </div>
        {similar.length > 0 && <section id="similar" className="mt-8">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xl font-semibold">{t("section.similar")}</h2>
            <a className="text-sm text-link" href={moreHref}>{t("property.similarMore")}</a>
          </div>
          {similar.length > 0 && (
            <div className="mt-3 flex gap-3 overflow-x-auto pb-2">
              {similar.map((item) => (
                <div key={item.id} className="w-[280px] shrink-0">
                  <PropertyCard item={item} locale={locale} month={t("price.perMonth")} beds={t("card.beds")} baths={t("card.baths")} parking={t("card.parking")} rentLabel={t("card.rent")} saleLabel={t("card.sale")} viewLabel={t("card.viewDetails")} verifiedLabel={t("card.verified")} saved={savedIds.has(item.id)} signedIn={Boolean(user)} />
                </div>
              ))}
            </div>
          )}
        </section>}
        <div className="mt-8">
          <RecentProperties
            heading={t("property.recent")}
            viewLabel={t("card.viewDetails")}
            current={{ slug: property.slug, title: property.title, price: rentBadge ? `${price} ${t("price.perMonth")}` : price, place, cover: property.coverUrl, href: `/property/${property.slug}` }}
          />
        </div>
      </div>
      <div className="fixed inset-x-0 bottom-16 z-30 border-t border-line bg-surface/95 px-4 py-3 backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-[1240px] items-center justify-between gap-3">
          <p className="min-w-0 truncate text-sm font-semibold text-brand">{price}{rentBadge ? <span className="font-normal text-muted"> {t("price.perMonth")}</span> : null}</p>
          {property.live && property.contactPhone && <a className="rounded-full bg-button px-4 py-2 text-sm font-semibold text-button-text" href={`tel:${property.contactPhone}`}>{t("property.contact")}</a>}
          {property.live && property.canContact && <a className="rounded-full bg-button px-4 py-2 text-sm font-semibold text-button-text" href="#inquiry">{t("cta.inquire")}</a>}
          {property.live && !user && !property.contactPhone && <a className="rounded-full bg-button px-4 py-2 text-sm font-semibold text-button-text" href={loginHref}>{t("cta.contactLogin")}</a>}
        </div>
      </div>
    </article>
  );
}

async function related(category: string, listingType: "RENT" | "SALE", cityId: string | undefined, currentId: string) {
  const primary = await listProperties({ category, listingType, cityId, pageSize: 4 });
  const picked = primary.items.filter((item) => item.id !== currentId);
  if (picked.length >= 3 || !cityId) return picked.slice(0, 3);
  const wider = await listProperties({ category, listingType, pageSize: 6 });
  const seen = new Set(picked.map((item) => item.id));
  for (const item of wider.items) {
    if (item.id !== currentId && !seen.has(item.id)) picked.push(item);
  }
  return picked.slice(0, 3);
}
