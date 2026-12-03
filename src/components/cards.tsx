import { categoryName, formatDate, formatMoney, placeName } from "@/lib/format";
import type { CardField, CardLayout } from "@/lib/builder-config";
import type { CardBusiness, CardPost, CardProperty } from "@/lib/types";
import { PropertyImage } from "@/components/property-image";
import { Impression, TrackLink } from "@/components/track";
import { FavoriteButton } from "@/components/listing-actions";

export function StatusBadge({ status, label }: { status?: string; label: string }) {
  const tone = status === "APPROVED" || status === "COMPLETED" || status === "ACTIVE" ? "text-ok" : status === "REJECTED" || status === "SUSPENDED" || status === "CANCELLED" || status === "EXPIRED" ? "text-danger" : "text-warn";
  return <span className={`rounded-full bg-chip px-2.5 py-1 text-xs font-medium ${tone}`}>{label}</span>;
}

export function PropertyCard({ item, locale, month, beds, baths, parking, rentLabel = "Rent", saleLabel = "Sale", viewLabel = "View details", verifiedLabel = "Verified", saved = false, signedIn = false, cards, statusLabel, closed = false, variant = "grid" }: { item: CardProperty; locale: string; month: string; sponsored?: string; featured?: string; beds: string; baths?: string; parking: string; rentLabel?: string; saleLabel?: string; viewLabel?: string; verifiedLabel?: string; saved?: boolean; signedIn?: boolean; cards?: CardLayout; statusLabel?: string; closed?: boolean; variant?: "grid" | "list" }) {
  const place = [item.areaName, placeName(locale, item.city)].filter(Boolean).join(", ");
  const sale = item.listingType === "SALE";
  const order: CardField[] = cards?.fields ?? ["image", "badge", "type", "title", "location", "price", "bedrooms", "bathrooms", "area", "button"];
  const on = (field: CardField) => order.includes(field) && (field !== "button" || cards?.showButton !== false);
  const shadow = cards?.shadow === "none" ? "none" : cards?.shadow === "strong" ? "0 28px 60px rgba(0,0,0,.45)" : undefined;
  const buttonText = cards ? (locale === "en" ? cards.buttonLabelEn || viewLabel : cards.buttonLabelNe || cards.buttonLabelEn || viewLabel) : viewLabel;
  const buttonStyle = cards?.buttonStyle === "solid"
    ? { background: cards.buttonColor || "var(--brand)", color: "#04221c" }
    : cards?.buttonStyle === "outline"
      ? { border: `1px solid ${cards.buttonColor || "var(--brand)"}`, color: cards.buttonColor || "var(--brand)" }
      : { color: cards?.buttonColor || "var(--brand)" };
  const spec = (field: CardField) => {
    if (field === "bedrooms" && item.bedrooms != null) {
      const rooms = item.category.slug === "room-rent";
      const template = rooms ? (locale === "en" ? "{count} room" : "{count} कोठा") : beds;
      return template.replace("{count}", String(item.bedrooms));
    }
    if (field === "bathrooms" && item.category.slug === "room-rent" && item.bathroomType) {
      if (item.bathroomType === "ATTACHED") return locale === "en" ? "Attached bath" : "संलग्न बाथरूम";
      return locale === "en" ? "Common bath" : "साझा बाथरूम";
    }
    if (field === "bathrooms" && item.bathrooms != null && baths) return baths.replace("{count}", String(item.bathrooms));
    if (field === "area" && item.size) return item.size;
    return "";
  };
  const specs = (["bedrooms", "bathrooms", "area"] as const).filter(on).map(spec).filter(Boolean);
  if (variant === "list") {
    const posted = item.approvedAt || item.createdAt;
    return (
      <article className="ks-card relative flex flex-col overflow-hidden sm:flex-row">
        {item.sponsoredId && <Impression id={item.sponsoredId} />}
        <TrackLink href={`/property/${item.slug}`} sponsoredId={item.sponsoredId} className="block sm:w-72 sm:shrink-0">
          <PropertyImage src={item.coverUrl} alt={item.title} ratio="16/10" mode="smart" blur={18} dim={38} fit="contain" position="center" />
        </TrackLink>
        <div className="flex min-w-0 flex-1 flex-col gap-1.5 p-4">
          <span className={`w-fit rounded-full px-2.5 py-1 text-xs font-semibold ${sale ? "bg-[#f5c451] text-[#2a2108]" : "bg-[#14b8a6] text-[#04221c]"}`}>{sale ? saleLabel : rentLabel}</span>
          <p className="text-xs font-medium uppercase tracking-wide text-muted">{categoryName(locale, item.category)}</p>
          <h3 className="line-clamp-2 font-semibold"><TrackLink href={`/property/${item.slug}`} sponsoredId={item.sponsoredId}>{item.title}</TrackLink></h3>
          {place && <p className="text-sm text-muted">{place}</p>}
          <p className="font-semibold text-brand">{formatMoney(item.price, item.currency, locale)}{item.listingType === "RENT" ? <span className="text-sm font-normal text-muted"> {month}</span> : null}</p>
          {specs.length > 0 && <p className="text-xs text-muted">{specs.join(" · ")}</p>}
          {posted && <p className="text-xs text-muted">{formatDate(posted, locale)}</p>}
          {!closed && <TrackLink href={`/property/${item.slug}`} sponsoredId={item.sponsoredId} className="mt-auto pt-2 text-sm font-medium text-brand">{viewLabel}</TrackLink>}
        </div>
        <div className="pointer-events-auto absolute right-3 top-3 z-40"><FavoriteButton propertyId={item.id} saved={saved} signedIn={signedIn} compact /></div>
      </article>
    );
  }
  const body = (
    <>
      {on("image") && (
        <div className="ks-card-photo relative">
          <PropertyImage src={item.coverUrl} alt={item.title} ratio={cards?.imageRatio || "16/10"} radius={cards?.imageRadius} mode={cards?.imageMode || "smart"} heightDesktop={cards?.imageHeightDesktop || 0} heightMobile={cards?.imageHeightMobile || 0} blur={cards?.imageBlur ?? 18} dim={cards?.imageDim ?? 38} fit={cards?.imageFit || "contain"} position={cards?.imagePosition || "center"} />
          {on("badge") && <span className={`ks-card-badge absolute left-2 top-2 z-20 rounded-full px-2 py-0.5 text-[10px] font-semibold sm:left-3 sm:top-3 sm:px-2.5 sm:py-1 sm:text-xs ${sale ? "bg-[#f5c451] text-[#2a2108]" : "bg-[#14b8a6] text-[#04221c]"}`}>{sale ? saleLabel : rentLabel}</span>}
          {statusLabel && <span className="absolute bottom-2 right-2 z-20 sm:bottom-3 sm:right-3"><StatusBadge status={item.status} label={statusLabel} /></span>}
          {on("verified") && item.status === "APPROVED" && <span className="absolute bottom-2 left-2 z-20 rounded-full bg-[#123f34] px-2 py-0.5 text-[10px] font-semibold text-[#d9fff1] sm:bottom-3 sm:left-3 sm:px-2.5 sm:py-1 sm:text-xs">{verifiedLabel}</span>}
        </div>
      )}
      <div className="ks-card-body flex flex-1 flex-col gap-1" style={{ ["--ks-card-pad" as string]: cards?.padding || "1rem" }}>
        {!on("image") && on("badge") && <span className={`w-fit rounded-full px-2 py-0.5 text-[10px] font-semibold sm:px-2.5 sm:py-1 sm:text-xs ${sale ? "bg-[#f5c451] text-[#2a2108]" : "bg-[#14b8a6] text-[#04221c]"}`}>{sale ? saleLabel : rentLabel}</span>}
        {statusLabel && !on("image") && <StatusBadge status={item.status} label={statusLabel} />}
        {on("type") && <p className="ks-card-type truncate text-[10px] font-medium text-muted sm:text-xs sm:uppercase sm:tracking-wide">{categoryName(locale, item.category)}</p>}
        {on("title") && <h3 className="ks-card-title line-clamp-2 min-h-[2.5em] font-semibold leading-snug">{item.title}</h3>}
        {on("location") && place && <p className="ks-card-place truncate text-[11px] text-muted sm:text-sm">{place}</p>}
        {on("price") && (
          <p className="ks-card-price flex min-w-0 items-baseline gap-1 overflow-hidden pt-0.5 font-semibold leading-tight" style={{ color: cards?.priceColor || "var(--brand)", fontSize: cards?.priceSize || undefined }}>
            <span className="truncate">{formatMoney(item.price, item.currency, locale)}</span>
            {item.listingType === "RENT" && (!cards || cards.showRentPeriod) ? <span className="shrink-0 text-[10px] font-normal text-muted sm:text-sm">{month}</span> : null}
          </p>
        )}
        {(specs.length > 0 || (item.parking && !cards)) && (
          <p className="truncate text-[11px] text-muted sm:flex sm:flex-wrap sm:gap-1.5 sm:overflow-visible sm:pt-1 sm:text-xs">
            <span className="sm:hidden">{[...specs, item.parking && !cards ? parking : ""].filter(Boolean).join(" · ")}</span>
            <span className="hidden sm:contents">
              {specs.map((specText) => <span key={specText} className="rounded-full bg-chip px-2 py-1">{specText}</span>)}
              {item.parking && !cards ? <span className="rounded-full bg-chip px-2 py-1">{parking}</span> : null}
            </span>
          </p>
        )}
        {on("posted") && item.createdAt && <p className="text-[10px] text-muted sm:text-xs">{formatDate(item.createdAt, locale)}</p>}
        {on("button") && !closed && <p className="mt-auto hidden w-fit pt-3 text-sm font-medium sm:block" style={{ ...buttonStyle, fontSize: "var(--ks-button, 0.875rem)", borderRadius: cards?.buttonStyle === "text" ? undefined : "999px", padding: cards?.buttonStyle === "text" ? undefined : "0.4rem 0.8rem" }}>{buttonText}</p>}
      </div>
    </>
  );
  return (
    <article
      className={`ks-card ks-property-card relative flex h-full flex-col overflow-hidden ${cards?.style === "outline" ? "bg-transparent" : ""}`}
      style={cards ? { background: cards.style === "outline" ? "transparent" : cards.background || undefined, borderColor: cards.border || undefined, borderRadius: cards.radius, boxShadow: shadow } : undefined}
    >
      {item.sponsoredId && <Impression id={item.sponsoredId} />}
      {closed ? <div className="flex h-full flex-col opacity-80">{body}</div> : <TrackLink href={`/property/${item.slug}`} sponsoredId={item.sponsoredId} className="flex h-full flex-col">{body}</TrackLink>}
      <div className="ks-card-save pointer-events-auto absolute right-2 top-2 z-40 sm:right-3 sm:top-3">
        <FavoriteButton propertyId={item.id} saved={saved} signedIn={signedIn} compact />
      </div>
    </article>
  );
}

export function BusinessCard({ item, locale, sponsored, viewLabel }: { item: CardBusiness; locale: string; sponsored: string; viewLabel?: string }) {
  return (
    <article className="ks-card flex h-full flex-col overflow-hidden">
      {item.sponsoredId && <Impression id={item.sponsoredId} />}
      <TrackLink href={`/business/${item.slug}`} sponsoredId={item.sponsoredId} className="flex h-full flex-col">
        <div className="relative h-36 bg-[#e7efe9]">
          {item.coverUrl ? <img src={item.coverUrl} alt="" className="h-full w-full object-cover" loading="lazy" /> : <ImageFallback />}
          {item.logoUrl ? <img src={item.logoUrl} alt="" className="absolute bottom-3 left-3 h-14 w-14 rounded-2xl border border-white bg-surface object-cover shadow-sm" /> : <span className="absolute bottom-3 left-3 grid h-14 w-14 place-items-center rounded-2xl bg-brand text-lg font-semibold text-on-brand">{item.name.slice(0, 1)}</span>}
          {item.isSponsored && <span className="absolute right-3 top-3 rounded-full bg-sponsored px-2.5 py-1 text-xs font-medium text-sponsored-ink">{sponsored}</span>}
        </div>
        <div className="flex flex-1 flex-col gap-1 p-4">
          <p className="text-xs font-medium text-muted">{categoryName(locale, item.category)}</p>
          <h3 className="text-lg font-semibold">{item.name}</h3>
          <p className="line-clamp-2 text-sm text-muted">{item.description}</p>
          <p className="text-sm">{placeName(locale, item.city)}</p>
          {viewLabel && <p className="mt-auto pt-2 text-sm font-medium text-brand">{viewLabel}</p>}
        </div>
      </TrackLink>
    </article>
  );
}

export function PostCard({ item, locale, typeLabel, sponsored }: { item: CardPost; locale: string; typeLabel: string; sponsored: string }) {
  const ends = item.endDate ? formatDate(item.endDate, locale) : "";
  return (
    <article className="ks-card flex h-full flex-col overflow-hidden">
      {item.sponsoredId && <Impression id={item.sponsoredId} />}
      <TrackLink href={`/offers/${item.slug}`} sponsoredId={item.sponsoredId} className="flex h-full flex-col">
        <div className="relative h-40 bg-[#e7efe9]">
          {item.coverUrl ? <img src={item.coverUrl} alt="" className="h-full w-full object-cover" loading="lazy" /> : <ImageFallback />}
          <span className="ks-offer-type absolute left-3 top-3 z-10 rounded-full px-2.5 py-1 text-xs font-semibold">{typeLabel}</span>
          {item.isSponsored && <span className="absolute right-3 top-3 rounded-full bg-sponsored px-2.5 py-1 text-xs font-medium text-sponsored-ink">{sponsored}</span>}
        </div>
        <div className="flex flex-1 flex-col gap-1 p-4">
          <h3 className="text-lg font-semibold">{item.title}</h3>
          <p className="line-clamp-2 text-sm text-muted">{item.excerpt}</p>
          <p className="mt-auto pt-2 text-sm">{item.businessName}{item.city ? ` · ${placeName(locale, item.city)}` : ""}</p>
          {ends && <p className="text-xs text-muted">{ends}</p>}
        </div>
      </TrackLink>
    </article>
  );
}

function ImageFallback() {
  return (
    <div className="grid h-full w-full place-items-center bg-[#e7efe9] text-brand" aria-hidden="true">
      <svg viewBox="0 0 48 48" className="h-10 w-10">
        <path fill="currentColor" d="M8 20 24 8l16 12v18a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2V20z" opacity=".25" />
        <path fill="none" stroke="currentColor" strokeWidth="2" d="M8 20 24 8l16 12M10 40V22m28 18V22M20 40V28h8v12" />
      </svg>
    </div>
  );
}

export function EmptyNote({ text, href, action }: { text: string; href?: string; action?: string }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed border-line bg-surface px-4 py-3">
      <p className="text-sm text-muted">{text}</p>
      {href && action && <a href={href} className="rounded-full bg-brand px-3 py-1.5 text-sm text-on-brand">{action}</a>}
    </div>
  );
}

export function Pager({ page, pageCount, path, params }: { page: number; pageCount: number; path: string; params: Record<string, string | undefined> }) {
  if (pageCount <= 1) return null;
  const href = (next: number) => {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) if (value && key !== "page") query.set(key, value);
    query.set("page", String(next));
    return `${path}?${query.toString()}`;
  };
  return (
    <div className="mt-8 flex justify-center gap-3 text-sm">
      {page > 1 && <a className="rounded-full border border-line px-4 py-2" href={href(page - 1)}>←</a>}
      <span className="rounded-full bg-chip px-4 py-2">{page} / {pageCount}</span>
      {page < pageCount && <a className="rounded-full border border-line px-4 py-2" href={href(page + 1)}>→</a>}
    </div>
  );
}
