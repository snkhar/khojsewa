import type { ReactNode } from "react";
import Link from "next/link";
import { BusinessCard, EmptyNote, PostCard } from "@/components/cards";
import { HeroCarousel } from "@/components/hero-carousel";
import { PropertyGrid } from "@/components/property-grid";
import { defaultCardLayout, type TileStyle } from "@/lib/builder-config";
import { SearchPanel } from "@/components/search-panel";
import { categoryName } from "@/lib/format";
import type { HomeSection, LayoutConfig } from "@/lib/builder-config";
import { heroOverlay } from "@/lib/theme";

type City = { id: string; name: string; nameNe: string };

export function HomeBlocks({
  locale,
  t,
  settings,
  cities,
  savedIds,
  signedIn = false,
  layout,
  categories = [],
  home,
}: {
  locale: string;
  t: (key: string, vars?: Record<string, string | number>) => string;
  settings: { platformName: string; heroTitle: string; heroSubtitle: string; hero: Parameters<typeof heroOverlay>[0]; searchLabel: string; videoHeadline: string; videoDescription: string; videoPrice: number; currency: string; why: { title: string; body: string }[] };
  cities: City[];
  savedIds: Set<string>;
  signedIn?: boolean;
  layout: LayoutConfig;
  categories?: { slug: string; nameEn: string; nameNe: string; defaultType: string | null }[];
  home: {
    recent: Parameters<typeof PropertyGrid>[0]["items"];
    rent: Parameters<typeof PropertyGrid>[0]["items"];
    sale: Parameters<typeof PropertyGrid>[0]["items"];
    featured: Parameters<typeof PropertyGrid>[0]["items"];
    latest: Parameters<typeof PropertyGrid>[0]["items"];
    businesses: Parameters<typeof BusinessCard>[0]["item"][];
    offers: Parameters<typeof PostCard>[0]["item"][];
    openings: Parameters<typeof PostCard>[0]["item"][];
    relocated: Parameters<typeof PostCard>[0]["item"][];
    sponsoredProperties: Parameters<typeof PropertyGrid>[0]["items"];
    sponsoredBusinesses: Parameters<typeof BusinessCard>[0]["item"][];
    categories: { id: string; slug: string; nameEn: string; nameNe: string; defaultType: string | null; count: number; image: string }[];
    places: { id: string; name: string; nameNe: string; count: number; image: string }[];
  };
}) {
  return (
    <div className="ks-home">
      {layout.sections.filter((section) => section.visible).map((section) => (
        <div key={section.id} className={section.type === "hero" ? undefined : "ks-rise"}>{renderSection(section)}</div>
      ))}
    </div>
  );

  function textOf(en: string, ne: string, fallback = "") {
    return (locale === "en" ? en || ne : ne || en) || fallback;
  }

  function frame(section: HomeSection, children: ReactNode) {
    const visibility = !section.mobile && !section.desktop ? "hidden" : !section.mobile ? "hidden md:block" : !section.desktop ? "md:hidden" : "";
    const space = section.spacing === "compact" ? "py-4" : section.spacing === "loose" ? "py-14" : "py-8";
    const width = section.width === "full" ? "max-w-none" : "max-w-7xl";
    return (
      <section className={visibility} style={{ background: section.bg || undefined }}>
        <div className={`mx-auto grid gap-4 px-4 ${width} ${space}`}>{children}</div>
      </section>
    );
  }

  function heading(section: HomeSection, fallback: string, subFallback = "", showAction = true) {
    const sub = textOf(section.subEn, section.subNe, subFallback);
    return (
      <div className="mb-2 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-3">
            <span className="ks-kicker" data-tone={section.type} />
            <h2 className="ks-title font-semibold tracking-tight">{textOf(section.headingEn, section.headingNe, fallback)}</h2>
          </div>
          {sub && <p className="ks-sub mt-2 max-w-2xl text-muted">{sub}</p>}
        </div>
        {showAction && section.href && textOf(section.buttonEn, section.buttonNe) && (
          <Link href={section.href} className="inline-flex w-fit shrink-0 items-center gap-2 rounded-full border border-line bg-surface px-4 py-2 text-sm font-medium transition hover:border-brand">
            {textOf(section.buttonEn, section.buttonNe)}
            <span aria-hidden="true">→</span>
          </Link>
        )}
      </div>
    );
  }

  function renderSection(section: HomeSection) {
    if (section.type === "hero") {
      const heroSlides = layout.heroSlider?.enabled ? layout.heroSlider.slides.filter((slide) => slide.visible && slide.image) : [];
      if (heroSlides.length) {
        return <HeroCarousel slides={layout.heroSlider.slides} autoplay={layout.heroSlider.autoplay} interval={layout.heroSlider.interval} height={layout.heroSlider.height} heights={{ desktop: layout.heroSlider.heightDesktop, tablet: layout.heroSlider.heightTablet, mobile: layout.heroSlider.heightMobile, minDesktop: layout.heroSlider.minHeightDesktop, minMobile: layout.heroSlider.minHeightMobile }} cities={cities} categories={categories} />;
      }
      const hero = settings.hero;
      const visibility = !section.mobile && !section.desktop ? "hidden" : !section.mobile ? "hidden md:block" : !section.desktop ? "md:hidden" : "";
      return (
        <section className={`relative isolate flex items-center overflow-hidden ${visibility}`} style={{ minHeight: hero.height }}>
          <div className="absolute inset-0 bg-cover bg-no-repeat" style={{ backgroundImage: `url(${hero.image})`, backgroundPosition: hero.position, backgroundSize: hero.size, opacity: hero.imageOpacity, filter: hero.blur ? `blur(${hero.blur}px)` : undefined, transform: hero.blur ? "scale(1.04)" : undefined }} />
          <div className="absolute inset-0" style={{ background: heroOverlay(hero) }} />
          <div className={`relative z-10 mx-auto grid w-full max-w-7xl items-center gap-6 px-4 py-8 lg:py-10 ${hero.align === "center" ? "text-center" : ""}`}>
            <div>
              <div className={`ks-rise max-w-3xl ${hero.align === "center" ? "mx-auto" : ""}`}>
                {hero.showBrand && <p className="text-xs font-semibold tracking-[0.42em] text-white/80">{settings.platformName.toUpperCase()}</p>}
                {hero.showHeading && <h1 className="ks-display mt-3 font-semibold tracking-tight text-white" style={{ color: "var(--ks-heading-on-hero, white)" }}>{settings.heroTitle}</h1>}
                {hero.showSubheading && <p className="mt-4 max-w-2xl leading-8 text-white/80" style={{ fontSize: "var(--ks-h2)" }}>{settings.heroSubtitle}</p>}
              </div>
              {hero.showSearch && <div className={`mt-8 ${hero.align === "center" ? "mx-auto max-w-4xl text-left" : ""}`}><SearchPanel cities={cities} variant="hero" label={settings.searchLabel || undefined} /></div>}
            </div>
          </div>
        </section>
      );
    }
    if (section.type === "rent" || section.type === "sale" || section.type === "featured" || section.type === "latest" || section.type === "sponsoredProperties") {
      const items = section.type === "rent" ? home.rent : section.type === "sale" ? home.sale : section.type === "featured" ? home.featured : section.type === "latest" ? home.latest : home.sponsoredProperties;
      const copy = section.type === "rent"
        ? ["section.forRent", "section.forRentSub"]
        : section.type === "sale"
          ? ["section.forSale", "section.forSaleSub"]
          : section.type === "featured"
            ? ["section.featured", ""]
            : section.type === "latest"
              ? ["section.recent", ""]
              : ["section.sponsored", ""];
      const cards = section.cards || defaultCardLayout();
      return frame(section, <>
        {heading(section, t(copy[0]), copy[1] ? t(copy[1]) : "")}
        {items.length === 0 ? <EmptyNote text={t("empty.properties")} action={t("cta.listProperty")} href="/dashboard/properties/new" /> : (
          <PropertyGrid items={items} cards={cards} locale={locale} month={t("price.perMonth")} beds={t("card.beds")} baths={t("card.baths")} parking={t("card.parking")} rentLabel={t("card.rent")} saleLabel={t("card.sale")} viewLabel={t("card.viewDetails")} verifiedLabel={t("card.verified")} savedIds={[...savedIds]} signedIn={signedIn} />
        )}
      </>);
    }
    if (section.type === "businesses" || section.type === "sponsoredBusinesses") {
      const items = section.type === "businesses" ? home.businesses : home.sponsoredBusinesses;
      return frame(section, <>
        {heading(section, t(section.type === "businesses" ? "section.businesses" : "section.sponsored"))}
        {items.length === 0 ? <EmptyNote text={t("empty.businesses")} action={t("cta.addBusiness")} href="/dashboard/businesses/new" /> : (
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
            {items.map((item) => <BusinessCard key={item.id} item={item} locale={locale} sponsored={t("card.sponsored")} viewLabel={t("card.viewBusiness")} />)}
          </div>
        )}
      </>);
    }
    if (section.type === "offers" || section.type === "openings" || section.type === "relocated") {
      const items = section.type === "offers" ? home.offers : section.type === "openings" ? home.openings : home.relocated;
      const title = section.type === "offers" ? "section.offers" : section.type === "openings" ? "section.openings" : "section.relocated";
      return frame(section, <>
        {heading(section, t(title))}
        {items.length === 0 ? <EmptyNote text={t("empty.offers")} /> : (
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
            {items.map((item) => <PostCard key={item.id} item={item} locale={locale} typeLabel={t(`type.${item.type}`)} sponsored={t("card.sponsored")} />)}
          </div>
        )}
      </>);
    }
    if (section.type === "promote" || section.type === "video") {
      return frame(section, heading(section, t(section.type === "video" ? "section.video" : "section.promote"), section.type === "video" ? settings.videoDescription : ""));
    }
    if (section.type === "locations") {
      const places = home.places.map((place) => ({
        id: place.id,
        href: `/properties?cityId=${place.id}`,
        name: locale === "en" ? place.name : place.nameNe || place.name,
        count: place.count,
        image: place.image,
      }));
      return frame(section, <>
        {heading(section, t("section.locations"), t("section.locationsSub"))}
        {places.length === 0 ? <EmptyNote text={t("empty.locations")} /> : <TileGrid style={section.tileStyle} items={places} countLabel={(count) => t("section.listings", { count })} wide />}
      </>);
    }
    if (section.type === "categories") {
      const categories = home.categories.map((category) => ({
        id: category.id,
        href: category.defaultType === "SALE" ? `/buy?category=${category.slug}` : `/rent?category=${category.slug}`,
        name: categoryName(locale, category),
        count: category.count,
        image: category.image,
      }));
      return frame(section, <>
        {heading(section, t("section.categories"), t("section.categoriesSub"))}
        <TileGrid style={section.tileStyle} items={categories} countLabel={(count) => t("section.listings", { count })} wide />
      </>);
    }
    if (section.type === "why") {
      return frame(section, <>
        {heading(section, t("section.why", { name: settings.platformName }))}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {settings.why.map((point, index) => (
            <article key={point.title} className="ks-card p-5">
              <span className="grid h-10 w-10 place-items-center rounded-2xl bg-chip text-brand"><WhyIcon index={index} /></span>
              <h3 className="mt-4 font-semibold">{point.title}</h3>
              <p className="mt-2 text-sm leading-6 text-muted">{point.body}</p>
            </article>
          ))}
        </div>
      </>);
    }
    return frame(section, <article className={`ks-card overflow-hidden ${section.image ? "md:grid md:grid-cols-2" : ""}`}>
      {section.image && <img src={section.image} alt="" className="h-56 w-full object-cover md:h-full md:min-h-64" />}
      <div className="flex flex-col justify-center p-6 md:p-8">
        <h2 className="ks-title font-semibold">{textOf(section.headingEn, section.headingNe)}</h2>
        {textOf(section.subEn, section.subNe) && <p className="mt-2 text-muted">{textOf(section.subEn, section.subNe)}</p>}
        {textOf(section.descriptionEn, section.descriptionNe) && <p className="mt-3 leading-7">{textOf(section.descriptionEn, section.descriptionNe)}</p>}
        {textOf(section.buttonEn, section.buttonNe) && <Link href={section.href || "/"} className="mt-5 inline-flex w-fit rounded-full bg-brand px-4 py-2 text-sm text-on-brand">{textOf(section.buttonEn, section.buttonNe)}</Link>}
      </div>
    </article>);
  }
}

function TileGrid({ style, items, countLabel, wide }: { style: TileStyle; items: { id: string; href: string; name: string; count: number; image: string }[]; countLabel: (count: number) => string; wide?: boolean }) {
  if (style === "name") {
    return (
      <div className="flex flex-wrap gap-2">
        {items.map((item) => (
          <Link key={item.id} href={item.href} className="rounded-full border border-line bg-surface px-4 py-2 text-sm font-medium">{item.name}</Link>
        ))}
      </div>
    );
  }
  if (style === "tile") {
    return (
      <div className={`grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 ${wide ? "xl:grid-cols-5" : ""}`}>
        {items.map((item) => (
          <Link key={item.id} href={item.href} className="flex min-h-24 flex-col justify-end rounded-2xl p-4 text-white" style={{ background: visualTone(item.id) }}>
            <span className="text-sm font-semibold leading-5">{item.name}</span>
            <span className="mt-1 text-xs text-white/80">{countLabel(item.count)}</span>
          </Link>
        ))}
      </div>
    );
  }
  if (style === "row") {
    return (
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        {items.map((item) => (
          <Link key={item.id} href={item.href} className="ks-card flex items-center gap-3 p-3">
            {item.image ? <img src={item.image} alt="" className="h-14 w-14 shrink-0 rounded-xl object-cover" /> : <span className="grid h-14 w-14 shrink-0 place-items-center rounded-xl text-sm font-semibold text-white" style={{ background: visualTone(item.id) }}>{item.name.slice(0, 1)}</span>}
            <span className="min-w-0">
              <span className="block truncate font-semibold">{item.name}</span>
              <span className="mt-1 block text-xs text-muted">{countLabel(item.count)}</span>
            </span>
          </Link>
        ))}
      </div>
    );
  }
  return (
    <div className={`grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 ${wide ? "xl:grid-cols-5" : ""}`}>
      {items.map((item) => (
        <Link key={item.id} href={item.href} className="ks-card group relative block h-36 overflow-hidden sm:h-44">
          {item.image ? <img src={item.image} alt="" className="h-full w-full object-cover" /> : <span className="absolute inset-0" style={{ background: visualTone(item.id) }} />}
          <span className="absolute inset-0 bg-gradient-to-t from-[#07111f]/88 via-[#07111f]/20 to-transparent" />
          <span className="absolute inset-x-3 bottom-3 text-white">
            <span className="block text-sm font-semibold leading-5">{item.name}</span>
            <span className="mt-1 block text-xs text-white/80">{countLabel(item.count)}</span>
          </span>
        </Link>
      ))}
    </div>
  );
}

function visualTone(seed: string) {
  const tones = ["linear-gradient(145deg,#0f3d4c,#14b8a6)", "linear-gradient(145deg,#12324a,#38bdf8)", "linear-gradient(145deg,#123a32,#34d399)", "linear-gradient(145deg,#3b2a12,#f5c451)", "linear-gradient(145deg,#1e1b4b,#818cf8)"];
  let total = 0;
  for (const char of seed) total += char.charCodeAt(0);
  return tones[total % tones.length];
}

function WhyIcon({ index }: { index: number }) {
  const paths = [
    "M12 3 5 6v5c0 4.2 2.8 7.2 7 8.8 4.2-1.6 7-4.6 7-8.8V6z",
    "M12 21s6-5.1 6-10a6 6 0 1 0-12 0c0 4.9 6 10 6 10z",
    "M8 10a4 4 0 1 1 8 0v1h1.5A1.5 1.5 0 0 1 19 12.5V18a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-5.5A1.5 1.5 0 0 1 6.5 11H8z",
    "M7 4h10v16H7zM9 8h6M9 12h6M9 16h4",
  ];
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
      <path d={paths[index % paths.length]} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  );
}

