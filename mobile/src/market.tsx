import { useEffect, useRef, useState } from "react";
import { FlatList, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { api, apiBase, setApiLocale } from "./api";
import { useCopy, useLocale, type Locale } from "./copy";
import { businessListPath, mediaUrl, propertyListPath, suggestPath, type Furnished, type ListingKind } from "./query";
import { theme } from "./theme";
import { BrandMark, Chip, Empty, Loading, Muted, Note, PropertyCard, Section, Skeleton } from "./ui";

export type Card = {
  id: string;
  slug?: string;
  title: string;
  price: number;
  currency: string;
  listingType: string;
  areaName?: string | null;
  city?: { name?: string; nameNe?: string } | null;
  coverUrl?: string | null;
  isSponsored?: boolean;
  isFeatured?: boolean;
  bedrooms?: number | null;
  negotiable?: boolean;
};

type Category = { id: string; slug: string; nameNe: string; nameEn?: string; defaultType?: "RENT" | "SALE" | null; count?: number; image?: string };
type Place = { id: string; name: string; nameNe: string; count?: number };
type Business = { id: string; slug: string; name: string; description?: string; coverUrl?: string | null; logoUrl?: string | null; category?: { nameNe: string; nameEn?: string } | null; city?: { name?: string; nameNe?: string } | null; isSponsored?: boolean };
type Offer = { id: string; slug: string; title: string; excerpt?: string; businessName?: string; coverUrl?: string | null; isSponsored?: boolean };
type Banner = { id: string; title: string; subtitle?: string | null; imageUrl?: string | null; linkUrl?: string | null };
type Suggestion = {
  locations: { id: string; name: string; nameNe: string; type: string }[];
  categories: { slug: string; nameEn: string; nameNe: string; defaultType: "RENT" | "SALE" | null }[];
  titles: { title: string; slug: string; listingType: string; city: { name: string; nameNe: string } | null }[];
};
type Page<T> = { items: T[]; page: number; pageCount: number; total: number };

function cityName(city: { name?: string; nameNe?: string } | null | undefined, locale: Locale) {
  if (!city) return "";
  return locale === "en" ? city.name || city.nameNe || "" : city.nameNe || city.name || "";
}

function money(amount: number, currency: string, locale: Locale, rent: boolean, month: string) {
  let label = `${currency} ${amount}`;
  try {
    label = new Intl.NumberFormat(locale === "en" ? "en-NP" : "ne-NP", { style: "currency", currency: currency || "NPR", maximumFractionDigits: 0 }).format(amount);
  } catch {
    label = `${currency || "NPR"} ${amount}`;
  }
  return rent ? `${label} ${month}` : label;
}

export function HomeScreen({
  platform,
  base,
  savedIds,
  onOpen,
  onFavorite,
  onSearch,
  onBrowse,
  onCities,
  onCity,
  onCategory,
  onBusiness,
  onOffer,
  onBanner,
}: {
  platform: string;
  base: string;
  savedIds: Set<string>;
  onOpen: (id: string) => void;
  onFavorite: (id: string) => void;
  onSearch: (q: string) => void;
  onBrowse: (kind: ListingKind) => void;
  onCities: () => void;
  onCity: (city: Place) => void;
  onCategory: (category: Category) => void;
  onBusiness: (id: string) => void;
  onOffer: (id: string) => void;
  onBanner: (link: string) => void;
}) {
  const copy = useCopy();
  const locale = useLocale();
  const [q, setQ] = useState("");
  const [recent, setRecent] = useState<Card[]>([]);
  const [rent, setRent] = useState<Card[]>([]);
  const [sale, setSale] = useState<Card[]>([]);
  const [featured, setFeatured] = useState<Card[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [places, setPlaces] = useState<Place[]>([]);
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const request = useRef(0);

  function load() {
    const current = ++request.current;
    setLoading(true);
    Promise.allSettled([
      api<{ home: { recent: Card[]; rent: Card[]; sale: Card[]; categories: Category[]; places: Place[] } }>("/api/home"),
      api<Page<Card>>("/api/properties?featured=1"),
      api<Page<Business>>("/api/businesses"),
      api<Page<Offer>>("/api/posts?page=1"),
      api<{ banners: Banner[] }>("/api/banners"),
    ]).then((results) => {
      if (current !== request.current) return;
      const [home, featuredPage, businessPage, postPage, bannerPage] = results;
      if (home.status === "fulfilled") {
        setRecent(home.value.home.recent || []);
        setRent(home.value.home.rent || []);
        setSale(home.value.home.sale || []);
        setCategories(home.value.home.categories || []);
        setPlaces(home.value.home.places || []);
        setError("");
      } else {
        setError(copy.serverDown);
      }
      setFeatured(featuredPage.status === "fulfilled" ? featuredPage.value.items : []);
      setBusinesses(businessPage.status === "fulfilled" ? businessPage.value.items.slice(0, 6) : []);
      setOffers(postPage.status === "fulfilled" ? postPage.value.items.slice(0, 6) : []);
      setBanners(bannerPage.status === "fulfilled" ? bannerPage.value.banners : []);
    }).finally(() => {
      if (current === request.current) setLoading(false);
    });
  }

  useEffect(load, [locale, copy.serverDown]);

  return (
    <ScrollView contentContainerStyle={styles.pad} keyboardShouldPersistTaps="handled">
      <View style={styles.brandRow}>
        <BrandMark size={36} />
        <Text style={styles.brand}>{platform || "KhojSewa"}</Text>
      </View>
      <Text style={styles.h1}>{copy.headline}</Text>
      <Muted>{copy.homeLead}</Muted>
      <View style={styles.searchRow}>
        <TextInput value={q} onChangeText={setQ} onSubmitEditing={() => onSearch(q.trim())} placeholder={copy.searchPh} placeholderTextColor={theme.muted} style={styles.search} returnKeyType="search" />
        <Pressable style={styles.searchGo} onPress={() => onSearch(q.trim())}><Text style={styles.searchGoText}>{copy.searchWord}</Text></Pressable>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        <Chip label={copy.location} onPress={onCities} />
        <Chip label={copy.rent} onPress={() => onBrowse("RENT")} />
        <Chip label={copy.buy} onPress={() => onBrowse("SALE")} />
        <Chip label={copy.business} onPress={() => onBrowse("BUSINESS")} />
      </ScrollView>
      {error ? <Note kind="error">{error}</Note> : null}
      {error ? <Pressable style={styles.retry} onPress={load}><Text style={styles.retryText}>{copy.retry}</Text></Pressable> : null}
      {loading ? <Skeleton style={styles.heroSkeleton} /> : null}
      <Section>{copy.categories}</Section>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {categories.map((item) => (
          <Pressable key={item.id} style={styles.shortcut} onPress={() => onCategory(item)}>
            {item.image ? <Image source={{ uri: mediaUrl(item.image, base) }} style={styles.shortcutImage} /> : <View style={styles.shortcutImage} />}
            <Text style={styles.shortcutText} numberOfLines={2}>{locale === "en" ? item.nameEn || item.nameNe : item.nameNe}</Text>
            {typeof item.count === "number" ? <Text style={styles.meta}>{item.count} {copy.listings}</Text> : null}
          </Pressable>
        ))}
      </ScrollView>
      <Section>{copy.location}</Section>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {places.map((item) => (
          <Pressable key={item.id} style={styles.place} onPress={() => onCity(item)}>
            <Text style={styles.cardTitle}>{locale === "en" ? item.name : item.nameNe || item.name}</Text>
            {typeof item.count === "number" ? <Text style={styles.meta}>{item.count} {copy.listings}</Text> : null}
          </Pressable>
        ))}
      </ScrollView>
      <Section>{copy.featured}</Section>
      {loading ? <Loading label={copy.loading} /> : featured.length ? featured.slice(0, 6).map((item) => (
        <PropertyCard key={item.id} {...cardProps(item, locale, copy, base, savedIds, onOpen, onFavorite)} />
      )) : <Muted>{copy.noListings}</Muted>}
      <View style={styles.sectionRow}><Section>{copy.rent}</Section><Pressable onPress={() => onBrowse("RENT")}><Text style={styles.link}>{copy.seeAll}</Text></Pressable></View>
      {rent.length ? rent.slice(0, 4).map((item) => <PropertyCard key={item.id} {...cardProps(item, locale, copy, base, savedIds, onOpen, onFavorite)} />) : <Muted>{copy.noListings}</Muted>}
      <View style={styles.sectionRow}><Section>{copy.buy}</Section><Pressable onPress={() => onBrowse("SALE")}><Text style={styles.link}>{copy.seeAll}</Text></Pressable></View>
      {sale.length ? sale.slice(0, 4).map((item) => <PropertyCard key={item.id} {...cardProps(item, locale, copy, base, savedIds, onOpen, onFavorite)} />) : <Muted>{copy.noListings}</Muted>}
      <View style={styles.sectionRow}><Section>{copy.recent}</Section><Pressable onPress={() => onBrowse("")}><Text style={styles.link}>{copy.seeAll}</Text></Pressable></View>
      {recent.length ? recent.slice(0, 4).map((item) => <PropertyCard key={item.id} {...cardProps(item, locale, copy, base, savedIds, onOpen, onFavorite)} />) : <Muted>{copy.noListings}</Muted>}
      <View style={styles.sectionRow}><Section>{copy.business}</Section><Pressable onPress={() => onBrowse("BUSINESS")}><Text style={styles.link}>{copy.seeAll}</Text></Pressable></View>
      {businesses.length ? businesses.map((item) => (
        <Pressable key={item.id} style={styles.info} onPress={() => onBusiness(item.slug || item.id)}>
          <Text style={styles.cardTitle}>{item.name}</Text>
          <Text style={styles.muted}>{[locale === "en" ? item.category?.nameEn || item.category?.nameNe : item.category?.nameNe, cityName(item.city, locale)].filter(Boolean).join(" · ")}</Text>
          {item.isSponsored ? <Text style={styles.meta}>{copy.sponsored}</Text> : null}
        </Pressable>
      )) : <Muted>{copy.noBusiness}</Muted>}
      {banners.length ? <Section>{copy.promo}</Section> : null}
      {banners.map((item) => (
        <Pressable key={item.id} style={styles.info} onPress={() => item.linkUrl && onBanner(item.linkUrl)}>
          {item.imageUrl ? <Image source={{ uri: mediaUrl(item.imageUrl, base) }} style={styles.banner} /> : null}
          <Text style={styles.cardTitle}>{item.title}</Text>
          {item.subtitle ? <Muted>{item.subtitle}</Muted> : null}
        </Pressable>
      ))}
      <Section>{copy.offers}</Section>
      {offers.length ? offers.map((item) => (
        <Pressable key={item.id} style={styles.info} onPress={() => onOffer(item.slug || item.id)}>
          <Text style={styles.cardTitle}>{item.title}</Text>
          {item.businessName ? <Text style={styles.muted}>{item.businessName}</Text> : null}
          {item.excerpt ? <Muted>{item.excerpt}</Muted> : null}
          {item.isSponsored ? <Text style={styles.meta}>{copy.sponsored}</Text> : null}
        </Pressable>
      )) : <Muted>{copy.noOffers}</Muted>}
    </ScrollView>
  );
}

function cardProps(item: Card, locale: Locale, copy: ReturnType<typeof useCopy>, base: string, savedIds: Set<string>, onOpen: (id: string) => void, onFavorite: (id: string) => void) {
  const place = [item.areaName, cityName(item.city, locale)].filter(Boolean).join(", ");
  const meta = [item.listingType === "RENT" ? copy.rent : copy.sale, item.bedrooms ? `${item.bedrooms} ${copy.beds}` : "", item.negotiable ? copy.negotiable : ""].filter(Boolean).join(" · ");
  return {
    title: item.title,
    price: money(item.price, item.currency, locale, item.listingType === "RENT", copy.month),
    place,
    meta,
    cover: mediaUrl(item.coverUrl, base),
    sponsored: item.isSponsored ? copy.sponsored : "",
    featured: item.isFeatured ? copy.featured : "",
    saved: savedIds.has(item.id),
    saveLabel: copy.heart,
    onPress: () => onOpen(item.slug || item.id),
    onFavorite: () => onFavorite(item.id),
  };
}

export function SearchScreen({
  initialKind,
  initialQuery,
  initialCategory,
  categoryLabel,
  initialCity,
  cityLabel,
  base,
  savedIds,
  onOpen,
  onFavorite,
  onOpenBusiness,
  onClear,
}: {
  initialKind: ListingKind;
  initialQuery: string;
  initialCategory: string;
  categoryLabel: string;
  initialCity: string;
  cityLabel: string;
  base: string;
  savedIds: Set<string>;
  onOpen: (id: string) => void;
  onFavorite: (id: string) => void;
  onOpenBusiness: (id: string) => void;
  onClear: () => void;
}) {
  const copy = useCopy();
  const locale = useLocale();
  const [kind, setKind] = useState<ListingKind>(initialKind);
  const [q, setQ] = useState(initialQuery);
  const [applied, setApplied] = useState(initialQuery);
  const [category, setCategory] = useState(initialCategory);
  const [categoryName, setCategoryName] = useState(categoryLabel);
  const [cityId, setCityId] = useState(initialCity);
  const [cityNameState, setCityNameState] = useState(cityLabel);
  const [provinceId, setProvinceId] = useState("");
  const [min, setMin] = useState("");
  const [max, setMax] = useState("");
  const [beds, setBeds] = useState("");
  const [furnished, setFurnished] = useState<Furnished>("");
  const [parking, setParking] = useState(false);
  const [featured, setFeatured] = useState(false);
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [pageCount, setPageCount] = useState(1);
  const [total, setTotal] = useState(0);
  const [open, setOpen] = useState(false);
  const [properties, setProperties] = useState<Card[]>([]);
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [cities, setCities] = useState<Place[]>([]);
  const [suggest, setSuggest] = useState<Suggestion | null>(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const request = useRef(0);
  const suggestRequest = useRef(0);

  useEffect(() => {
    const path = kind === "BUSINESS" ? "/api/categories?kind=business" : "/api/categories";
    api<{ categories: Category[] }>(path).then((data) => setCategories(data.categories)).catch(() => setCategories([]));
  }, [kind]);

  useEffect(() => {
    api<{ cities: Place[] }>("/api/locations?cities=1").then((data) => setCities(data.cities || [])).catch(() => setCities([]));
  }, []);

  useEffect(() => {
    const text = q.trim();
    if (text.length < 2) {
      setSuggest(null);
      return;
    }
    const current = ++suggestRequest.current;
    const timer = setTimeout(() => {
      api<Suggestion>(suggestPath(text)).then((data) => {
        if (current === suggestRequest.current) setSuggest(data);
      }).catch(() => {
        if (current === suggestRequest.current) setSuggest(null);
      });
    }, 350);
    return () => clearTimeout(timer);
  }, [q, locale]);

  useEffect(() => {
    const current = ++request.current;
    setLoading(true);
    setMessage("");
    const propertySort = sort === "price_asc" || sort === "price_desc" || sort === "oldest" || sort === "updated" || sort === "featured" || sort === "published" ? sort : "newest";
    const run = kind === "BUSINESS"
      ? api<Page<Business>>(businessListPath({ q: applied, category, cityId, provinceId, featured, sort: sort === "featured" || sort === "popular" ? sort : "", page }))
      : api<Page<Card>>(propertyListPath({ q: applied, listingType: kind === "RENT" || kind === "SALE" ? kind : "", category, cityId, provinceId, min, max, beds, furnished, parking, featured, sort: propertySort, page }));
    run.then((data) => {
      if (current !== request.current) return;
      if (kind === "BUSINESS") setBusinesses((data as Page<Business>).items);
      else setProperties((data as Page<Card>).items);
      setPageCount(data.pageCount || 1);
      setTotal(data.total || 0);
    }).catch((reason) => {
      if (current !== request.current) return;
      setMessage(reason instanceof Error ? reason.message : copy.searchFailed);
      setProperties([]);
      setBusinesses([]);
    }).finally(() => {
      if (current === request.current) setLoading(false);
    });
  }, [kind, applied, category, cityId, provinceId, min, max, beds, furnished, parking, featured, sort, page, locale, copy.searchFailed]);

  function clear() {
    setQ("");
    setApplied("");
    setCategory("");
    setCategoryName("");
    setCityId("");
    setCityNameState("");
    setProvinceId("");
    setMin("");
    setMax("");
    setBeds("");
    setFurnished("");
    setParking(false);
    setFeatured(false);
    setSort("newest");
    setPage(1);
    setSuggest(null);
    onClear();
  }

  const chips = [
    applied ? { key: "q", label: applied } : null,
    category ? { key: "category", label: categoryName || category } : null,
    cityId ? { key: "city", label: cityNameState || copy.location } : null,
    min ? { key: "min", label: `${copy.min} ${min}` } : null,
    max ? { key: "max", label: `${copy.max} ${max}` } : null,
    beds ? { key: "beds", label: `${beds}+ ${copy.beds}` } : null,
    furnished ? { key: "furnished", label: furnished === "FURNISHED" ? copy.furnishedFull : furnished === "SEMI_FURNISHED" ? copy.semi : copy.unfurnished } : null,
    parking ? { key: "parking", label: copy.parking } : null,
    featured ? { key: "featured", label: copy.featured } : null,
    sort !== "newest" ? { key: "sort", label: sortLabel(sort, copy) } : null,
  ].filter((item): item is { key: string; label: string } => Boolean(item));
  const propertySorts = kind === "BUSINESS" ? ["newest", "featured", "popular"] : kind === "RENT" || kind === "SALE" ? ["newest", "price_asc", "price_desc", "oldest", "updated", "featured"] : ["newest", "oldest", "updated", "featured"];
  const rows: Array<Card | Business> = kind === "BUSINESS" ? businesses : properties;

  return (
    <View style={styles.flex}>
      <FlatList
        data={rows}
        keyExtractor={(item) => item.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.pad}
        ListHeaderComponent={
          <View style={styles.block}>
            <View style={styles.row}>
              {(["RENT", "SALE", "BUSINESS"] as const).map((item) => (
                <Chip key={item} label={item === "RENT" ? copy.rent : item === "SALE" ? copy.buy : copy.business} on={kind === item} onPress={() => { setKind(item); setCategory(""); setCategoryName(""); setPage(1); if (item !== "RENT" && item !== "SALE" && (sort === "price_asc" || sort === "price_desc")) setSort("newest"); if (item === "BUSINESS" && (sort === "oldest" || sort === "updated")) setSort("newest"); }} />
              ))}
              <Chip label={copy.all} on={kind === ""} onPress={() => { setKind(""); setPage(1); if (sort === "price_asc" || sort === "price_desc" || sort === "popular") setSort("newest"); }} />
            </View>
            <TextInput value={q} onChangeText={setQ} onSubmitEditing={() => { setApplied(q.trim()); setPage(1); setSuggest(null); }} placeholder={copy.searchPh} placeholderTextColor={theme.muted} style={styles.search} returnKeyType="search" />
            <View style={styles.row}>
              <Chip label={copy.searchWord} onPress={() => { setApplied(q.trim()); setPage(1); setSuggest(null); }} />
              <Chip label={open ? copy.hideFilters : copy.filters} on={open} onPress={() => setOpen(!open)} />
              <Chip label={copy.clearAll} onPress={clear} />
            </View>
            {suggest && q.trim().length >= 2 ? <SuggestionList locale={locale} data={suggest} onTitle={(slug) => { setSuggest(null); onOpen(slug); }} onCategory={(item) => { setCategory(item.slug); setCategoryName(locale === "en" ? item.nameEn || item.nameNe : item.nameNe); if (item.defaultType === "SALE" || item.defaultType === "RENT") setKind(item.defaultType); setPage(1); setSuggest(null); }} onPlace={(item) => { if (item.type === "CITY") { setCityId(item.id); setCityNameState(locale === "en" ? item.name : item.nameNe || item.name); } else if (item.type === "PROVINCE") setProvinceId(item.id); else { setQ(locale === "en" ? item.name : item.nameNe || item.name); setApplied(locale === "en" ? item.name : item.nameNe || item.name); } setPage(1); setSuggest(null); }} /> : null}
            {chips.length ? <View style={styles.row}>{chips.map((item) => <View key={item.key} style={styles.applied}><Text style={styles.appliedText}>{item.label}</Text></View>)}</View> : null}
            {open ? (
              <View style={styles.block}>
                <Section>{copy.category}</Section>
                <View style={styles.row}>{categories.map((item) => <Chip key={item.id} label={locale === "en" ? item.nameEn || item.nameNe : item.nameNe} on={category === item.slug} onPress={() => { setCategory(item.slug); setCategoryName(locale === "en" ? item.nameEn || item.nameNe : item.nameNe); setPage(1); }} />)}</View>
                <Section>{copy.location}</Section>
                <View style={styles.row}><Chip label={copy.anyPlace} on={!cityId} onPress={() => { setCityId(""); setCityNameState(""); setPage(1); }} />{cities.map((item) => <Chip key={item.id} label={locale === "en" ? item.name : item.nameNe || item.name} on={cityId === item.id} onPress={() => { setCityId(item.id); setCityNameState(locale === "en" ? item.name : item.nameNe || item.name); setPage(1); }} />)}</View>
                {kind !== "BUSINESS" ? (
                  <View style={styles.block}>
                    <TextInput value={min} onChangeText={(value) => { setMin(value.replace(/[^\d]/g, "")); setPage(1); }} placeholder={copy.min} placeholderTextColor={theme.muted} keyboardType="numeric" style={styles.search} />
                    <TextInput value={max} onChangeText={(value) => { setMax(value.replace(/[^\d]/g, "")); setPage(1); }} placeholder={copy.max} placeholderTextColor={theme.muted} keyboardType="numeric" style={styles.search} />
                    <Section>{copy.beds}</Section>
                    <View style={styles.row}>{["", "1", "2", "3", "4", "5"].map((item) => <Chip key={item || "any"} label={item ? `${item}+` : copy.anyPlace} on={beds === item} onPress={() => { setBeds(item); setPage(1); }} />)}</View>
                    <Section>{copy.furnished}</Section>
                    <View style={styles.row}>
                      <Chip label={copy.anyPlace} on={!furnished} onPress={() => { setFurnished(""); setPage(1); }} />
                      <Chip label={copy.furnishedFull} on={furnished === "FURNISHED"} onPress={() => { setFurnished("FURNISHED"); setPage(1); }} />
                      <Chip label={copy.semi} on={furnished === "SEMI_FURNISHED"} onPress={() => { setFurnished("SEMI_FURNISHED"); setPage(1); }} />
                      <Chip label={copy.unfurnished} on={furnished === "UNFURNISHED"} onPress={() => { setFurnished("UNFURNISHED"); setPage(1); }} />
                    </View>
                    <View style={styles.row}>
                      <Chip label={copy.parking} on={parking} onPress={() => { setParking(!parking); setPage(1); }} />
                      <Chip label={copy.featured} on={featured} onPress={() => { setFeatured(!featured); setPage(1); }} />
                    </View>
                  </View>
                ) : <Chip label={copy.featured} on={featured} onPress={() => { setFeatured(!featured); setPage(1); }} />}
                <Section>{copy.sort}</Section>
                <View style={styles.row}>{propertySorts.map((item) => <Chip key={item} label={sortLabel(item, copy)} on={sort === item} onPress={() => { setSort(item); setPage(1); }} />)}</View>
              </View>
            ) : null}
            <Muted>{loading ? copy.loading : `${total} ${copy.results}`}</Muted>
            {message ? <Note kind="error">{message}</Note> : null}
          </View>
        }
        ListEmptyComponent={loading ? <Loading label={copy.loading} /> : <Empty title={copy.noResults} hint={copy.searchHint} />}
        renderItem={({ item }) => "name" in item ? (
          <Pressable style={styles.info} onPress={() => onOpenBusiness(item.slug || item.id)}>
            <Text style={styles.cardTitle}>{item.name}</Text>
            <Text style={styles.muted}>{[locale === "en" ? item.category?.nameEn || item.category?.nameNe : item.category?.nameNe, cityName(item.city, locale)].filter(Boolean).join(" · ")}</Text>
          </Pressable>
        ) : <PropertyCard {...cardProps(item, locale, copy, base, savedIds, onOpen, onFavorite)} />}
        ListFooterComponent={pageCount > 1 ? (
          <View style={styles.row}>
            <Chip label={copy.previous} onPress={() => setPage(Math.max(1, page - 1))} />
            <Text style={styles.muted}>{copy.page} {page} / {pageCount}</Text>
            <Chip label={copy.next} onPress={() => setPage(Math.min(pageCount, page + 1))} />
          </View>
        ) : undefined}
      />
    </View>
  );
}

function SuggestionList({ locale, data, onTitle, onCategory, onPlace }: { locale: Locale; data: Suggestion; onTitle: (slug: string) => void; onCategory: (item: Suggestion["categories"][number]) => void; onPlace: (item: Suggestion["locations"][number]) => void }) {
  const copy = useCopy();
  const empty = !data.titles.length && !data.categories.length && !data.locations.length;
  return (
    <View style={styles.suggest}>
      <Text style={styles.meta}>{copy.suggestions}</Text>
      {empty ? <Muted>{copy.noSuggest}</Muted> : null}
      {data.titles.map((item) => <Pressable key={item.slug} style={styles.suggestItem} onPress={() => onTitle(item.slug)}><Text style={styles.cardTitle}>{item.title}</Text></Pressable>)}
      {data.categories.map((item) => <Pressable key={item.slug} style={styles.suggestItem} onPress={() => onCategory(item)}><Text>{locale === "en" ? item.nameEn || item.nameNe : item.nameNe}</Text></Pressable>)}
      {data.locations.map((item) => <Pressable key={item.id} style={styles.suggestItem} onPress={() => onPlace(item)}><Text>{locale === "en" ? item.name : item.nameNe || item.name}</Text></Pressable>)}
    </View>
  );
}

function sortLabel(sort: string, copy: ReturnType<typeof useCopy>) {
  if (sort === "price_asc") return copy.lowPrice;
  if (sort === "price_desc") return copy.highPrice;
  if (sort === "oldest") return copy.oldest;
  if (sort === "updated") return copy.updated;
  if (sort === "featured") return copy.featuredFirst;
  if (sort === "popular") return copy.popular;
  return copy.newest;
}

export function useApiBase(locale: Locale) {
  const [base, setBase] = useState("");
  const [problem, setProblem] = useState("");
  useEffect(() => {
    setApiLocale(locale);
    apiBase().then((value) => { setBase(value); setProblem(""); }).catch((reason) => {
      setBase("");
      setProblem(reason instanceof Error ? reason.message : "");
    });
  }, [locale]);
  return { base, problem };
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  pad: { padding: theme.pad, gap: theme.gap, paddingBottom: 28 },
  block: { gap: theme.gap },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  brand: { color: theme.brand, fontSize: 13, fontWeight: "800", letterSpacing: 0.6 },
  h1: { fontSize: 30, lineHeight: 36, fontWeight: "800", color: theme.ink },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8, alignItems: "center" },
  searchRow: { flexDirection: "row", gap: 8, alignItems: "center" },
  search: { flex: 1, backgroundColor: theme.card, borderWidth: 1, borderColor: theme.line, borderRadius: 16, minHeight: theme.touch, paddingHorizontal: 14, color: theme.ink },
  searchGo: { minHeight: theme.touch, paddingHorizontal: 14, borderRadius: 16, backgroundColor: theme.brand, alignItems: "center", justifyContent: "center" },
  searchGoText: { color: theme.brandInk, fontWeight: "800" },
  shortcut: { width: 132, borderRadius: 16, overflow: "hidden", backgroundColor: theme.card, borderWidth: 1, borderColor: theme.line },
  shortcutImage: { width: "100%", height: 78, backgroundColor: theme.line },
  shortcutText: { paddingHorizontal: 10, paddingTop: 8, color: theme.ink, fontWeight: "700" },
  meta: { color: theme.brand, fontSize: 12, fontWeight: "700", paddingHorizontal: 10, paddingBottom: 8 },
  place: { minWidth: 120, minHeight: theme.touch, borderRadius: 16, backgroundColor: theme.card, borderWidth: 1, borderColor: theme.line, padding: 10, justifyContent: "center" },
  sectionRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  link: { color: theme.brand, fontWeight: "800", minHeight: theme.touch, textAlignVertical: "center" },
  info: { backgroundColor: theme.card, borderRadius: theme.radius, borderWidth: 1, borderColor: theme.line, padding: 14, gap: 4, marginBottom: 10 },
  cardTitle: { color: theme.ink, fontSize: 16, fontWeight: "700" },
  muted: { color: theme.muted, lineHeight: 20 },
  banner: { width: "100%", height: 140, borderRadius: 12, backgroundColor: theme.line },
  heroSkeleton: { height: 180 },
  retry: { alignSelf: "flex-start", minHeight: theme.touch, justifyContent: "center" },
  retryText: { color: theme.brand, fontWeight: "800" },
  applied: { backgroundColor: "#e7f4f1", borderRadius: 999, paddingHorizontal: 10, minHeight: 32, justifyContent: "center" },
  appliedText: { color: theme.brand, fontWeight: "700" },
  suggest: { backgroundColor: theme.card, borderRadius: 16, borderWidth: 1, borderColor: theme.line, padding: 8, gap: 4 },
  suggestItem: { minHeight: theme.touch, justifyContent: "center", paddingHorizontal: 8 },
});
