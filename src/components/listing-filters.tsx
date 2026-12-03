"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useI18n } from "@/components/providers";
import { placeName } from "@/lib/format";

type Place = { id: string; parentId: string | null; name: string; nameNe: string; type: string };
type City = { id: string; name: string; nameNe: string; provinceId: string; districtId: string };
type Area = { cityId: string; name: string };
type Category = { slug: string; nameEn: string; nameNe: string };
type Suggestion = {
  locations: { id: string; name: string; nameNe: string; type: string }[];
  categories: { slug: string; nameEn: string; nameNe: string; defaultType: string | null }[];
  titles: { title: string; slug: string; listingType: string; city: { name: string; nameNe: string } | null }[];
};

const rentBands = [
  ["", "filters.band"],
  ["0-15000", "filters.rent1"],
  ["15000-30000", "filters.rent2"],
  ["30000-60000", "filters.rent3"],
  ["60000-", "filters.rent4"],
] as const;
const saleBands = [
  ["", "filters.band"],
  ["0-5000000", "filters.sale1"],
  ["5000000-15000000", "filters.sale2"],
  ["15000000-40000000", "filters.sale3"],
  ["40000000-", "filters.sale4"],
] as const;

export function ListingFilters({
  path,
  listingType,
  places,
  cities,
  areas = [],
  categories,
  values,
  showPrice = true,
}: {
  path: string;
  listingType?: "RENT" | "SALE";
  places?: Place[];
  cities: City[];
  areas?: Area[];
  categories: Category[];
  values: Record<string, string | undefined>;
  showPrice?: boolean;
}) {
  const { t, locale } = useI18n();
  const router = useRouter();
  const [sheet, setSheet] = useState(false);
  const [provinceId, setProvinceId] = useState(values.provinceId || "");
  const [districtId, setDistrictId] = useState(values.districtId || "");
  const [cityId, setCityId] = useState(values.cityId || "");
  const [min, setMin] = useState(values.min || "");
  const [max, setMax] = useState(values.max || "");
  const [q, setQ] = useState(values.q || "");
  const [suggest, setSuggest] = useState<Suggestion | null>(null);
  const [openSuggest, setOpenSuggest] = useState(false);
  const [active, setActive] = useState(-1);
  const [recent, setRecent] = useState<{ label: string; href: string }[]>([]);
  const box = useRef<HTMLDivElement>(null);
  const field = "w-full rounded-2xl border border-line bg-surface px-3 py-2 text-sm";

  useEffect(() => {
    if (!places) return;
    try {
      const saved = JSON.parse(window.localStorage.getItem("ks-recent-search") || "[]");
      if (Array.isArray(saved)) setRecent(saved.filter((item) => item && typeof item.href === "string").slice(0, 5));
    } catch {
      setRecent([]);
    }
  }, [places]);

  useEffect(() => {
    if (!places) return;
    if (q.trim().length < 2) {
      setSuggest(null);
      return;
    }
    const timer = window.setTimeout(async () => {
      const response = await fetch(`/api/search/suggest?q=${encodeURIComponent(q.trim())}`);
      if (!response.ok) return;
      setSuggest(await response.json());
      setOpenSuggest(true);
      setActive(-1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [places, q]);

  if (!places) return <SimpleFilters path={path} cities={cities} categories={categories} values={values} showPrice={showPrice} />;

  const districts = places.filter((place) => place.type === "district" && (!provinceId || place.parentId === provinceId));
  const cityList = cities.filter((city) => (districtId ? city.districtId === districtId : provinceId ? city.provinceId === provinceId : true));
  const areaList = areas.filter((area) => !cityId || area.cityId === cityId).filter((area, index, list) => cityId || list.findIndex((item) => item.name.toLocaleLowerCase() === area.name.toLocaleLowerCase()) === index);
  const bands = listingType === "SALE" ? saleBands : rentBands;
  const suggestions = [
    ...(suggest?.locations || []).map((item) => ({ kind: "location" as const, label: placeName(locale, item), item })),
    ...(suggest?.categories || []).map((item) => ({ kind: "category" as const, label: locale === "en" ? item.nameEn : item.nameNe, item })),
    ...(suggest?.titles || []).map((item) => ({ kind: "title" as const, label: item.title, item })),
  ];

  function remember(label: string, href: string) {
    const next = [{ label, href }, ...recent.filter((item) => item.href !== href)].slice(0, 5);
    setRecent(next);
    window.localStorage.setItem("ks-recent-search", JSON.stringify(next));
  }

  function submit(form: HTMLFormElement) {
    const data = new FormData(form);
    const params = new URLSearchParams();
    for (const [key, value] of data.entries()) if (String(value).trim()) params.set(key, String(value).trim());
    const href = `${path}?${params.toString()}`;
    const label = String(data.get("q") || data.get("area") || t("search.filters"));
    remember(label, href);
    setSheet(false);
    router.push(href);
  }

  function choose(index: number) {
    const pick = suggestions[index];
    if (!pick) return;
    if (pick.kind === "title") {
      window.location.href = `/property/${pick.item.slug}`;
      return;
    }
    if (pick.kind === "category") {
      const params = new URLSearchParams(window.location.search);
      params.set("category", pick.item.slug);
      params.delete("page");
      router.push(`${path}?${params.toString()}`);
      return;
    }
    const params = new URLSearchParams(window.location.search);
    params.delete("page");
    if (pick.item.type === "province") {
      params.set("provinceId", pick.item.id);
      params.delete("districtId");
      params.delete("cityId");
    } else if (pick.item.type === "district") {
      params.set("districtId", pick.item.id);
      params.delete("cityId");
    } else {
      params.set("cityId", pick.item.id);
    }
    params.delete("q");
    router.push(`${path}?${params.toString()}`);
  }

  const form = (
    <form className="grid gap-3" onSubmit={(event) => { event.preventDefault(); submit(event.currentTarget); }}>
      {values.view === "list" || values.view === "map" ? <input type="hidden" name="view" value={values.view} /> : null}
      <div ref={box} className="relative">
        <label className="grid gap-1 text-sm">{t("search.keyword")}
          <input name="q" value={q} className={field} autoComplete="off" placeholder={t("search.keywordPh")} onChange={(event) => setQ(event.target.value)} onFocus={() => setOpenSuggest(true)} onKeyDown={(event) => {
            if (event.key === "Escape") setOpenSuggest(false);
            if (!suggestions.length) return;
            if (event.key === "ArrowDown") { event.preventDefault(); setActive((value) => Math.min(suggestions.length - 1, value + 1)); }
            if (event.key === "ArrowUp") { event.preventDefault(); setActive((value) => Math.max(0, value - 1)); }
            if (event.key === "Enter" && active >= 0) { event.preventDefault(); choose(active); }
          }} />
        </label>
        {q && <button type="button" className="absolute bottom-2 right-2 text-xs text-muted" onClick={() => { setQ(""); setSuggest(null); }}>{t("search.clearQuery")}</button>}
        {openSuggest && q.trim().length >= 2 && (
          <div className="absolute z-20 mt-1 max-h-64 w-full overflow-y-auto rounded-2xl border border-line bg-surface p-1 shadow-lg">
            {suggestions.length === 0 && <p className="px-3 py-2 text-sm text-muted">{t("search.noSuggest")}</p>}
            {suggestions.map((item, index) => (
              <button key={`${item.kind}-${item.label}-${index}`} type="button" className={`block w-full rounded-xl px-3 py-2 text-left text-sm ${index === active ? "bg-chip" : ""}`} onMouseDown={(event) => { event.preventDefault(); choose(index); }}>
                {item.label}
              </button>
            ))}
          </div>
        )}
      </div>
      <label className="grid gap-1 text-sm">{t("form.category")}
        <select name="category" defaultValue={values.category || ""} className={field}>
          <option value="">{t("search.all")}</option>
          {categories.map((category) => <option key={category.slug} value={category.slug}>{locale === "en" ? category.nameEn : category.nameNe}</option>)}
        </select>
      </label>
      <label className="grid gap-1 text-sm">{t("form.province")}
        <select name="provinceId" value={provinceId} className={field} onChange={(event) => { setProvinceId(event.target.value); setDistrictId(""); setCityId(""); }}>
          <option value="">{t("search.anyLocation")}</option>
          {places.filter((place) => place.type === "province").map((place) => <option key={place.id} value={place.id}>{placeName(locale, place)}</option>)}
        </select>
      </label>
      <label className="grid gap-1 text-sm">{t("form.district")}
        <select name="districtId" value={districtId} className={field} onChange={(event) => { setDistrictId(event.target.value); setCityId(""); }}>
          <option value="">{t("search.anyLocation")}</option>
          {districts.map((place) => <option key={place.id} value={place.id}>{placeName(locale, place)}</option>)}
        </select>
      </label>
      <label className="grid gap-1 text-sm">{t("form.city")}
        <select name="cityId" value={cityId} className={field} onChange={(event) => setCityId(event.target.value)}>
          <option value="">{t("search.anyLocation")}</option>
          {cityList.map((city) => <option key={city.id} value={city.id}>{placeName(locale, city)}</option>)}
        </select>
      </label>
      <label className="grid gap-1 text-sm">{t("search.area")}
        <select name="area" defaultValue={values.area || ""} className={field}>
          <option value="">{t("search.anyLocation")}</option>
          {areaList.map((area) => <option key={`${area.cityId}-${area.name}`} value={area.name}>{area.name}</option>)}
        </select>
      </label>
      <label className="grid gap-1 text-sm">{t("filters.band")}
        <select className={field} defaultValue="" onChange={(event) => { const [low, high] = event.target.value.split("-"); setMin(low || ""); setMax(high || ""); }}>
          {bands.map(([value, key]) => <option key={value || "any"} value={value}>{t(key)}</option>)}
        </select>
      </label>
      <div className="grid grid-cols-2 gap-2">
        <input name="min" inputMode="numeric" value={min} onChange={(event) => setMin(event.target.value)} placeholder={t("filters.min")} className={field} />
        <input name="max" inputMode="numeric" value={max} onChange={(event) => setMax(event.target.value)} placeholder={t("filters.max")} className={field} />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <input name="beds" type="number" min="0" max="20" defaultValue={values.beds} placeholder={t("filters.beds")} className={field} />
        <input name="baths" type="number" min="0" max="20" defaultValue={values.baths} placeholder={t("filters.baths")} className={field} />
      </div>
      <label className="grid gap-1 text-sm">{t("form.furnished")}
        <select name="furnished" defaultValue={values.furnished || ""} className={field}>
          <option value="">{t("form.furnished")}</option>
          {["FURNISHED", "SEMI_FURNISHED", "UNFURNISHED"].map((item) => <option key={item} value={item}>{t(`furnished.${item}`)}</option>)}
        </select>
      </label>
      <label className="flex items-center gap-2 text-sm"><input name="parking" value="1" type="checkbox" defaultChecked={values.parking === "1"} />{t("filters.parkingOnly")}</label>
      <label className="flex items-center gap-2 text-sm"><input name="featured" value="1" type="checkbox" defaultChecked={values.featured === "1"} />{t("sort.featured")}</label>
      <label className="flex items-center gap-2 text-sm"><input name="images" value="1" type="checkbox" defaultChecked={values.images === "1"} />{t("search.withPhotos")}</label>
      <label className="flex items-center gap-2 text-sm"><input name="fresh" value="1" type="checkbox" defaultChecked={values.fresh === "1"} />{t("search.fresh")}</label>
      <label className="grid gap-1 text-sm">{t("filters.sort")}
        <select name="sort" defaultValue={values.sort || "newest"} className={field}>
          <option value="newest">{t("sort.newest")}</option>
          <option value="oldest">{t("sort.oldest")}</option>
          <option value="updated">{t("sort.updated")}</option>
          {listingType && <option value="price_asc">{t("sort.price_asc")}</option>}
          {listingType && <option value="price_desc">{t("sort.price_desc")}</option>}
          <option value="featured">{t("sort.featured")}</option>
        </select>
      </label>
      <button className="rounded-2xl bg-brand px-4 py-2 text-sm text-on-brand" type="submit">{t("common.filter")}</button>
      <button type="button" className="rounded-2xl border border-line px-4 py-2 text-sm" onClick={() => navigator.geolocation?.getCurrentPosition((position) => {
        const params = new URLSearchParams(window.location.search);
        params.set("lat", position.coords.latitude.toFixed(4));
        params.set("lng", position.coords.longitude.toFixed(4));
        router.push(`${path}?${params.toString()}`);
      })}>{t("search.near")}</button>
      {!q && recent.length > 0 && (
        <div>
          <p className="text-xs font-medium text-muted">{t("search.recent")}</p>
          <div className="mt-1 flex flex-wrap gap-1">{recent.map((item) => <a key={item.href} href={item.href} className="rounded-full bg-chip px-2 py-1 text-xs">{item.label}</a>)}</div>
        </div>
      )}
    </form>
  );

  return (
    <div>
      <button type="button" className="rounded-full bg-brand px-4 py-2 text-sm text-on-brand lg:hidden" onClick={() => setSheet(true)}>{t("search.filters")}</button>
      <aside className="hidden lg:block">{form}</aside>
      {sheet && (
        <div className="fixed inset-0 z-50 flex flex-col bg-bg lg:hidden">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <p className="font-semibold">{t("search.filters")}</p>
            <button type="button" className="rounded-full border border-line px-3 py-1 text-sm" onClick={() => setSheet(false)}>{t("common.close")}</button>
          </div>
          <div className="flex-1 overflow-y-auto p-4">{form}</div>
        </div>
      )}
    </div>
  );
}

function SimpleFilters({
  path,
  cities,
  categories,
  values,
  showPrice,
}: {
  path: string;
  cities: { id: string; name: string; nameNe: string }[];
  categories: Category[];
  values: Record<string, string | undefined>;
  showPrice: boolean;
}) {
  const { t, locale } = useI18n();
  const router = useRouter();
  const field = "rounded-2xl border border-line bg-surface px-3 py-2 text-sm";
  return (
    <form className="grid gap-2 rounded-3xl border border-line bg-chip/40 p-3 md:grid-cols-4" onSubmit={(event) => {
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      const params = new URLSearchParams();
      for (const [key, value] of data.entries()) if (String(value)) params.set(key, String(value));
      router.push(`${path}?${params.toString()}`);
    }}>
      <input name="q" defaultValue={values.q} placeholder={t("search.keywordPh")} className={field} />
      <select name="category" defaultValue={values.category || ""} className={field}>
        <option value="">{t("form.category")}</option>
        {categories.map((category) => <option key={category.slug} value={category.slug}>{locale === "en" ? category.nameEn : category.nameNe}</option>)}
      </select>
      <select name="cityId" defaultValue={values.cityId || ""} className={field}>
        <option value="">{t("search.anyLocation")}</option>
        {cities.map((city) => <option key={city.id} value={city.id}>{placeName(locale, city)}</option>)}
      </select>
      {showPrice && <input name="min" type="number" defaultValue={values.min} placeholder={t("filters.min")} className={field} />}
      {showPrice && <input name="max" type="number" defaultValue={values.max} placeholder={t("filters.max")} className={field} />}
      {showPrice && <input name="beds" type="number" min="0" defaultValue={values.beds} placeholder={t("filters.beds")} className={field} />}
      <select name="sort" defaultValue={values.sort || "newest"} className={field}>
        <option value="newest">{t("sort.newest")}</option>
        {showPrice && <option value="price_asc">{t("sort.price_asc")}</option>}
        {showPrice && <option value="price_desc">{t("sort.price_desc")}</option>}
        <option value="featured">{t("sort.featured")}</option>
        {!showPrice && <option value="popular">{t("sort.popular")}</option>}
      </select>
      <button className="rounded-2xl bg-brand px-4 py-2 text-sm text-on-brand" type="submit">{t("common.filter")}</button>
    </form>
  );
}
