import { favoriteIds, listProperties } from "@/server/properties";
import { busiestCities, cityChoices, listingAreas, listPropertyCategories, searchLocations } from "@/server/catalog";
import { getI18n } from "@/server/current-user";
import { ListingFilters } from "@/components/listing-filters";
import { EmptyNote, Pager, PropertyCard } from "@/components/cards";
import { MapView } from "@/components/map-view";
import { categoryName, formatMoney, placeName } from "@/lib/format";

export async function PropertyListing({ titleKey, listingType, path, params }: { titleKey: string; listingType?: "RENT" | "SALE"; path: string; params: Record<string, string | undefined> }) {
  const { t, locale, user } = await getI18n();
  const [result, categories, cities, places, areas, busy, savedIds] = await Promise.all([
    listProperties({
      listingType,
      q: params.q?.slice(0, 80),
      category: params.category,
      provinceId: params.provinceId,
      districtId: params.districtId,
      cityId: params.cityId,
      area: params.area?.slice(0, 80),
      minPrice: bounded(params.min),
      maxPrice: bounded(params.max),
      bedrooms: bounded(params.beds, 20),
      bathrooms: bounded(params.baths, 20),
      furnished: params.furnished,
      parking: params.parking === "1",
      featured: params.featured === "1",
      withImages: params.images === "1",
      fresh: params.fresh === "1",
      sort: params.sort,
      page: params.view === "map" ? 1 : bounded(params.page, 1000),
      pageSize: params.view === "map" ? 48 : undefined,
      lat: bounded(params.lat, 90),
      lng: bounded(params.lng, 180),
      recordSearch: true,
    }),
    listPropertyCategories(listingType),
    cityChoices(),
    searchLocations(),
    listingAreas(),
    busiestCities(),
    user ? favoriteIds(user.id) : Promise.resolve([]),
  ]);
  const saved = new Set(savedIds);
  const city = cities.find((item) => item.id === params.cityId);
  const district = places.find((item) => item.id === params.districtId);
  const province = places.find((item) => item.id === params.provinceId);
  const place = city ? placeName(locale, city) : district ? placeName(locale, district) : province ? placeName(locale, province) : params.area || "";
  const heading = place
    ? t(listingType === "RENT" ? "search.rentIn" : listingType === "SALE" ? "search.saleIn" : "search.allIn", { place })
    : t(titleKey);
  const chips = chipList(params, { categories, cities, places, locale, t });
  const view = params.view === "list" || params.view === "map" ? params.view : "grid";
  const points = result.items
    .filter((item) => item.latitude != null && item.longitude != null && !item.exactLocation)
    .map((item) => ({
      lat: item.latitude as number,
      lng: item.longitude as number,
      label: item.title,
      href: `/property/${item.slug}`,
      price: `${formatMoney(item.price, item.currency, locale)}${item.listingType === "RENT" ? ` ${t("price.perMonth")}` : ""}`,
      place: [item.areaName, placeName(locale, item.city)].filter(Boolean).join(", "),
      image: item.coverUrl,
    }));
  const popular = busy
    .map((row) => ({ ...row, city: cities.find((item) => item.id === row.cityId) }))
    .filter((row) => row.city);
  return (
    <div className="mx-auto grid w-full max-w-7xl gap-6 px-4 py-6 lg:grid-cols-[280px_minmax(0,1fr)]">
      <ListingFilters path={path} listingType={listingType} places={places} cities={cities} areas={areas} categories={categories} values={params} />
      <div className="min-w-0">
        <div className="flex flex-wrap gap-2 text-sm">
          {(["/properties", "/rent", "/buy"] as const).map((href) => (
            <a key={href} href={keep(href, params)} className={`rounded-full px-3 py-1 ${path === href ? "bg-brand text-on-brand" : "border border-line bg-surface"}`}>
              {href === "/rent" ? t("search.rent") : href === "/buy" ? t("search.buy") : t("search.all")}
            </a>
          ))}
        </div>
        <h1 className="mt-4 text-3xl font-semibold">{heading}</h1>
        <p className="mt-1 text-sm text-muted">{t("search.showing", { count: result.total })}</p>
        {chips.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {chips.map((chip) => (
              <a key={chip.key} href={drop(path, params, chip.key)} className="rounded-full border border-line bg-surface px-3 py-1 text-xs">{chip.label} ×</a>
            ))}
            <a href={path} className="text-sm text-brand">{t("search.clear")}</a>
          </div>
        )}
        <div className="mt-4 flex flex-wrap gap-2 text-sm">
          <a className={`rounded-full px-3 py-1 ${view === "grid" ? "bg-brand text-on-brand" : "border border-line bg-surface"}`} href={setView(path, params, undefined)}>{t("search.grid")}</a>
          <a className={`rounded-full px-3 py-1 ${view === "list" ? "bg-brand text-on-brand" : "border border-line bg-surface"}`} href={setView(path, params, "list")}>{t("search.list")}</a>
          <a className={`rounded-full px-3 py-1 ${view === "map" ? "bg-brand text-on-brand" : "border border-line bg-surface"}`} href={setView(path, params, "map")}>{t("cta.map")}</a>
        </div>
        {popular.length > 0 && !place && (
          <div className="mt-4">
            <p className="text-xs font-medium text-muted">{t("search.places")}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {popular.map((item) => (
                <a key={item.cityId} href={result.items.length ? keep(path, { ...params, cityId: item.cityId, page: undefined }) : `${path}?cityId=${item.cityId}`} className="rounded-full border border-line px-3 py-1 text-sm">
                  {placeName(locale, item.city)} · {item.count}
                </a>
              ))}
            </div>
          </div>
        )}
        {view === "map" && (
          <div className="mt-4">
            {points.length === 0 && <p className="mb-2 text-sm text-muted">{t("search.mapEmpty")}</p>}
            <MapView points={points} viewLabel={t("card.viewDetails")} />
          </div>
        )}
        <div className={view === "list" ? "mt-6 grid gap-3" : "mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3"}>
          {result.items.map((item) => (
            <PropertyCard
              key={item.id}
              item={item}
              locale={locale}
              variant={view === "list" ? "list" : "grid"}
              month={t("price.perMonth")}
              beds={t("card.beds")}
              baths={t("card.baths")}
              parking={t("card.parking")}
              rentLabel={t("card.rent")}
              saleLabel={t("card.sale")}
              viewLabel={t("card.viewDetails")}
              verifiedLabel={t("card.verified")}
              saved={saved.has(item.id)}
              signedIn={Boolean(user)}
            />
          ))}
        </div>
        {!result.items.length && (
          <div className="mt-6 grid gap-3">
            <EmptyNote text={t("search.none")} href={path} action={t("search.clear")} />
            <p className="text-sm text-muted">{t("search.noneHint")}</p>
          </div>
        )}
        <Pager page={result.page} pageCount={result.pageCount} path={path} params={params} />
      </div>
    </div>
  );
}

function bounded(value: string | undefined, max = 1e12) {
  if (!value) return undefined;
  const number = Number(value);
  if (!Number.isFinite(number) || number < 0 || number > max) return undefined;
  return number;
}

function query(params: Record<string, string | undefined>, omit: string[] = []) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) if (value && !omit.includes(key)) search.set(key, value);
  const text = search.toString();
  return text ? `?${text}` : "";
}

function keep(path: string, params: Record<string, string | undefined>) {
  return `${path}${query(params, ["page"])}`;
}

function drop(path: string, params: Record<string, string | undefined>, key: string) {
  const extra = key === "price" ? ["min", "max"] : key === "near" ? ["lat", "lng"] : [key];
  return `${path}${query(params, ["page", ...extra])}`;
}

function setView(path: string, params: Record<string, string | undefined>, view?: string) {
  return `${path}${query({ ...params, view, page: undefined })}`;
}

function chipList(
  params: Record<string, string | undefined>,
  source: {
    categories: { slug: string; nameEn: string; nameNe: string }[];
    cities: { id: string; name: string; nameNe: string }[];
    places: { id: string; name: string; nameNe: string }[];
    locale: string;
    t: (key: string, vars?: Record<string, string | number>) => string;
  },
) {
  const chips: { key: string; label: string }[] = [];
  if (params.q) chips.push({ key: "q", label: params.q });
  const category = source.categories.find((item) => item.slug === params.category);
  if (category) chips.push({ key: "category", label: categoryName(source.locale, category) });
  const province = source.places.find((item) => item.id === params.provinceId);
  if (province) chips.push({ key: "provinceId", label: placeName(source.locale, province) });
  const district = source.places.find((item) => item.id === params.districtId);
  if (district) chips.push({ key: "districtId", label: placeName(source.locale, district) });
  const city = source.cities.find((item) => item.id === params.cityId);
  if (city) chips.push({ key: "cityId", label: placeName(source.locale, city) });
  if (params.area) chips.push({ key: "area", label: params.area });
  if (params.min || params.max) chips.push({ key: "price", label: `${params.min || "0"} – ${params.max || ""}` });
  if (params.beds) chips.push({ key: "beds", label: source.t("card.beds", { count: params.beds }) });
  if (params.baths) chips.push({ key: "baths", label: source.t("card.baths", { count: params.baths }) });
  if (params.furnished) chips.push({ key: "furnished", label: source.t(`furnished.${params.furnished}`) });
  if (params.parking === "1") chips.push({ key: "parking", label: source.t("filters.parkingOnly") });
  if (params.featured === "1") chips.push({ key: "featured", label: source.t("sort.featured") });
  if (params.images === "1") chips.push({ key: "images", label: source.t("search.withPhotos") });
  if (params.fresh === "1") chips.push({ key: "fresh", label: source.t("search.fresh") });
  if (params.lat && params.lng) chips.push({ key: "near", label: source.t("search.near") });
  return chips;
}
