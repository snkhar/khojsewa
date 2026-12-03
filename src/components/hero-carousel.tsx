"use client";

import { useEffect, useState } from "react";
import type { HeroSlide } from "@/lib/builder-config";
import { hexToRgba } from "@/lib/theme";
import { placeName } from "@/lib/format";
import { useI18n } from "@/components/providers";

type City = { id: string; name: string; nameNe: string };
type Category = { slug: string; nameEn: string; nameNe: string; defaultType: string | null };

const RENT_PRICES = [
  ["", "Any price"],
  ["0-15000", "Under NPR 15,000"],
  ["15000-30000", "NPR 15,000 – 30,000"],
  ["30000-60000", "NPR 30,000 – 60,000"],
  ["60000-", "NPR 60,000+"],
] as const;
const BUY_PRICES = [
  ["", "Any price"],
  ["0-5000000", "Under NPR 50 lakh"],
  ["5000000-15000000", "NPR 50 lakh – 1.5 cr"],
  ["15000000-40000000", "NPR 1.5 cr – 4 cr"],
  ["40000000-", "NPR 4 cr+"],
] as const;

function paint(value: string, highlight: string, color: string) {
  if (!highlight || !value.includes(highlight)) return value;
  const start = value.indexOf(highlight);
  return (
    <>
      {value.slice(0, start)}
      <span style={{ color }}>{highlight}</span>
      {value.slice(start + highlight.length)}
    </>
  );
}

type Band = "desktop" | "tablet" | "mobile";
export type HeroHeights = { desktop: number; tablet: number; mobile: number; minDesktop: number; minMobile: number };

export function HeroCarousel({
  slides,
  autoplay,
  interval,
  height,
  heights,
  cities,
  categories,
  startId = "",
  previewBand,
}: {
  slides: HeroSlide[];
  autoplay: boolean;
  interval: number;
  height: number;
  heights?: HeroHeights;
  cities: City[];
  categories: Category[];
  startId?: string;
  previewBand?: Band;
}) {
  const { locale } = useI18n();
  const [band, setBand] = useState<Band>(previewBand || "desktop");
  const [reduce, setReduce] = useState(false);
  const [paused, setPaused] = useState(false);
  const [index, setIndex] = useState(0);
  const [touchX, setTouchX] = useState<number | null>(null);
  const mobile = band === "mobile";
  const visible = slides.filter((slide) => slide.visible && slide.image && (mobile ? slide.mobile : slide.desktop));
  const count = visible.length;

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const applyMotion = () => setReduce(motion.matches);
    applyMotion();
    motion.addEventListener("change", applyMotion);
    if (previewBand) {
      setBand(previewBand);
      return () => motion.removeEventListener("change", applyMotion);
    }
    const mobileQuery = window.matchMedia("(max-width: 767px)");
    const tabletQuery = window.matchMedia("(max-width: 1099px)");
    const apply = () => setBand(mobileQuery.matches ? "mobile" : tabletQuery.matches ? "tablet" : "desktop");
    apply();
    mobileQuery.addEventListener("change", apply);
    tabletQuery.addEventListener("change", apply);
    return () => {
      motion.removeEventListener("change", applyMotion);
      mobileQuery.removeEventListener("change", apply);
      tabletQuery.removeEventListener("change", apply);
    };
  }, [previewBand]);

  useEffect(() => {
    if (!startId) return;
    const found = visible.findIndex((slide) => slide.id === startId);
    if (found >= 0) setIndex(found);
  }, [startId, visible]);

  useEffect(() => {
    if (!autoplay || paused || reduce || count < 2) return;
    const timer = window.setInterval(() => setIndex((current) => (current + 1) % count), interval * 1000);
    return () => window.clearInterval(timer);
  }, [autoplay, paused, reduce, count, interval]);

  if (!count) return null;
  const slide = visible[index % count];
  const heading = locale === "en" ? slide.headingEn : slide.headingNe || slide.headingEn;
  const highlight = locale === "en" ? slide.highlightEn : slide.highlightNe || slide.highlightEn;
  const badge = locale === "en" ? slide.badgeEn : slide.badgeNe;
  const subtitle = locale === "en" ? slide.subEn : slide.subNe;
  const picture = mobile && slide.mobileImage ? slide.mobileImage : slide.image;
  const position = mobile && slide.imagePositionMobile ? slide.imagePositionMobile : slide.imagePosition;
  const requested = heights ? (band === "mobile" ? heights.mobile : band === "tablet" ? heights.tablet : heights.desktop) : height;
  const floor = heights ? (band === "mobile" ? heights.minMobile : band === "desktop" ? heights.minDesktop : 0) : 0;
  const minHeight = Math.max(requested, floor);

  function go(step: number) {
    setIndex((current) => (current + step + count) % count);
  }

  return (
    <section
      className="relative isolate overflow-hidden bg-[#07111f] text-white"
      style={{ minHeight }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={(event) => setTouchX(event.changedTouches[0]?.clientX ?? null)}
      onTouchEnd={(event) => {
        if (touchX == null) return;
        const delta = (event.changedTouches[0]?.clientX ?? touchX) - touchX;
        if (Math.abs(delta) > 40) go(delta < 0 ? 1 : -1);
        setTouchX(null);
      }}
    >
      <img src={picture} alt="" fetchPriority="high" decoding="async" className="absolute inset-0 h-full w-full" style={{ objectFit: slide.imageSize, objectPosition: position }} />
      <div className="absolute inset-0" style={{ background: `linear-gradient(100deg, ${hexToRgba(slide.overlay, Math.min(0.82, slide.overlayOpacity / 100))} 0%, ${hexToRgba(slide.overlay, 0.28)} 46%, transparent 76%)` }} />
      <div className={`relative z-10 mx-auto flex w-full max-w-7xl flex-col justify-center px-4 pb-16 pt-8 sm:px-16 sm:py-16 ${slide.align === "center" ? "items-center text-center" : "items-start"}`} style={{ minHeight }}>
        <div style={{ maxWidth: slide.contentWidth }}>
          {badge && <p className="inline-flex rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs font-medium tracking-wide backdrop-blur">{badge}</p>}
          <h1 className="ks-display mt-3 whitespace-pre-line" style={{ color: slide.headingColor, fontSize: mobile ? undefined : `clamp(2.1rem, 5vw, ${slide.headingSize})`, fontWeight: slide.headingWeight }}>
            {paint(heading, highlight, slide.highlightColor)}
          </h1>
          {subtitle && <p className="mt-4 max-w-xl text-base leading-7 sm:text-lg" style={{ color: slide.textColor }}>{subtitle}</p>}
          {slide.showSearch && <HeroSearch cities={cities} categories={categories} label={locale === "en" ? slide.searchButtonEn : slide.searchButtonNe} />}
          {slide.showButton && slide.buttonEn && (
            <a href={slide.buttonHref} className="mt-6 inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-semibold" style={{ background: slide.buttonBg, color: slide.buttonColor, border: slide.buttonBorder ? `1px solid ${slide.buttonBorder}` : undefined }}>
              {locale === "en" ? slide.buttonEn : slide.buttonNe || slide.buttonEn}
              {slide.buttonIcon && <span aria-hidden="true">{slide.buttonIcon}</span>}
            </a>
          )}
          {slide.chips.length > 0 && (
            <ul className={`mt-6 flex flex-wrap gap-3 text-sm ${slide.align === "center" ? "justify-center" : ""}`}>
              {slide.chips.map((item) => (
                <li key={item.id} className="inline-flex items-center gap-2 rounded-full bg-black/25 px-3 py-1.5 backdrop-blur">
                  {item.icon && <span aria-hidden="true">{item.icon}</span>}
                  <span>{locale === "en" ? item.labelEn : item.labelNe || item.labelEn}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      {count > 1 && (
        <>
          <button type="button" className="absolute bottom-4 left-3 z-20 grid h-11 w-11 place-items-center rounded-full bg-black/40 text-2xl text-white backdrop-blur sm:bottom-auto sm:top-1/2 sm:-translate-y-1/2" onClick={() => go(-1)} aria-label="Previous">‹</button>
          <button type="button" className="absolute bottom-4 right-3 z-20 grid h-11 w-11 place-items-center rounded-full bg-black/40 text-2xl text-white backdrop-blur sm:bottom-auto sm:top-1/2 sm:-translate-y-1/2" onClick={() => go(1)} aria-label="Next">›</button>
          <div className="absolute inset-x-0 bottom-5 z-20 flex justify-center gap-2">
            {visible.map((item, dot) => (
              <button key={item.id} type="button" aria-label={item.name} className={`h-2.5 rounded-full ${dot === index % count ? "w-6 bg-white" : "w-2.5 bg-white/45"}`} onClick={() => setIndex(dot)} />
            ))}
          </div>
        </>
      )}
    </section>
  );
}

function HeroSearch({ cities, categories, label }: { cities: City[]; categories: Category[]; label: string }) {
  const { locale } = useI18n();
  const [tab, setTab] = useState<"rent" | "buy">("rent");
  const [cityId, setCityId] = useState("");
  const [category, setCategory] = useState("");
  const [price, setPrice] = useState("");
  const choices = categories.filter((item) => !item.defaultType || item.defaultType === (tab === "rent" ? "RENT" : "SALE"));
  const prices = tab === "rent" ? RENT_PRICES : BUY_PRICES;
  const field = "ks-search-select h-12 w-full rounded-xl border border-white/15 bg-[rgb(255_255_255/0.06)] px-2 text-sm text-white outline-none";
  return (
    <form
      className="mt-4 w-full max-w-3xl rounded-[1.35rem] border border-white/20 bg-[rgb(255_255_255/0.08)] p-2 text-white shadow-[0_22px_50px_rgba(0,0,0,.22)] ring-1 ring-inset ring-white/10 backdrop-blur-xl sm:mt-6"
      onSubmit={(event) => {
        event.preventDefault();
        const params = new URLSearchParams();
        if (cityId) params.set("cityId", cityId);
        if (category) params.set("category", category);
        const [min, max] = price.split("-");
        if (min) params.set("min", min);
        if (max) params.set("max", max);
        window.location.href = `${tab === "rent" ? "/rent" : "/buy"}?${params.toString()}`;
      }}
    >
      <div className="mb-2 flex gap-1 px-1">
        {(["rent", "buy"] as const).map((value) => (
          <button key={value} type="button" aria-pressed={tab === value} className={`rounded-xl px-4 py-2 text-sm font-medium ${tab === value ? "bg-white text-[#10211f] shadow-sm" : "text-white/80 hover:bg-white/10"}`} onClick={() => { setTab(value); setCategory(""); setPrice(""); }}>
            {value === "rent" ? (locale === "en" ? "Rent" : "भाडा") : (locale === "en" ? "Buy" : "किन्न")}
          </button>
        ))}
      </div>
      <div className="grid gap-2 md:grid-cols-[1fr_1fr_1fr_auto]">
        <select className={field} value={cityId} aria-label="Location" onChange={(event) => setCityId(event.target.value)}>
          <option value="">{locale === "en" ? "Select Location" : "स्थान छान्नुहोस्"}</option>
          {cities.map((city) => <option key={city.id} value={city.id}>{placeName(locale, city)}</option>)}
        </select>
        <select className={field} value={category} aria-label="Property type" onChange={(event) => setCategory(event.target.value)}>
          <option value="">{locale === "en" ? "Property Type" : "सम्पत्तिको प्रकार"}</option>
          {choices.map((item) => <option key={item.slug} value={item.slug}>{locale === "en" ? item.nameEn : item.nameNe}</option>)}
        </select>
        <select className={field} value={price} aria-label="Price range" onChange={(event) => setPrice(event.target.value)}>
          {prices.map(([value, name]) => <option key={value || "any"} value={value}>{name}</option>)}
        </select>
        <button className="h-12 rounded-xl bg-[#14b8a6] px-5 text-sm font-semibold text-white" type="submit">{label || "Search"}</button>
      </div>
    </form>
  );
}
