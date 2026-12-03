import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, BackHandler, FlatList, Image, KeyboardAvoidingView, Linking, Platform, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import * as ImagePicker from "expo-image-picker";
import * as Notifications from "expo-notifications";
import * as SecureStore from "expo-secure-store";
import { ApiError, api, apiBase, defaultApiBase, getToken, setApiBase, setApiLocale, setToken } from "./src/api";
import { authProblem, propertyProblem, textProblem } from "./src/checks";
import { fieldNote, LocaleProvider, useCopy, useLocale, type Locale } from "./src/copy";
import { propertySlugFromUrl, routeAfterHardwareBack } from "./src/links";
import { statusLabel, roleLabel } from "./src/labels";
import { HomeScreen, SearchScreen, useApiBase, type Card } from "./src/market";
import { mediaUrl, type ListingKind } from "./src/query";
import { theme } from "./src/theme";
import { BrandMark, Btn, BtnSecondary, Empty, Field, Loading, Muted, Note, PropertyCard } from "./src/ui";
import { AccountScreen, BusinessView, CategoryList, CityList, ForgotScreen, InquiryList, InquiryThreadView, NoticeList, Onboarding, PostView, PropertyDetail, RequestList } from "./src/screens";

type Tab = "home" | "explore" | "add" | "saved" | "profile";
type AddMode = "menu" | "property" | "business" | "promotion" | "video";

type Property = Card & {
  status?: string;
  rejectionReason?: string | null;
};

type Route =
  | { name: "detail"; id: string }
  | { name: "categories" }
  | { name: "cities" }
  | { name: "inquiries" }
  | { name: "thread"; id: string }
  | { name: "notices" }
  | { name: "requests" }
  | { name: "account" }
  | { name: "forgot" }
  | { name: "business"; id: string }
  | { name: "post"; id: string }
  | null;
type Business = { id: string; name: string; status?: string; category?: { nameNe: string } | null };
type Category = { id: string; nameNe: string; nameEn?: string };
type User = { id: string; name: string; email: string; role: string };
type Settings = { platformName: string; currency: string; videoPrice: number };

const tabIds: Tab[] = ["home", "explore", "add", "saved", "profile"];

export default function App() {
  const [tab, setTab] = useState<Tab>("home");
  const [route, setRoute] = useState<Route>(null);
  const [locale, setLocale] = useState<Locale>("ne");
  const [intro, setIntro] = useState(false);
  const [filters, setFilters] = useState({ category: "", categoryLabel: "", cityId: "", cityLabel: "", kind: "RENT" as ListingKind, q: "" });
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [settings, setSettings] = useState<Settings>({ platformName: "KhojSewa", currency: "NPR", videoPrice: 3000 });
  const [ready, setReady] = useState(false);

  const refreshUser = useCallback(async () => {
    const token = await getToken();
    if (!token) {
      setUser(null);
      return;
    }
    try {
      const data = await api<{ user: User | null }>("/api/auth/me");
      if (!data.user) {
        await setToken(null);
        setUser(null);
        return;
      }
      setUser(data.user);
      void registerPush();
    } catch (error) {
      if (error instanceof ApiError && (error.code === "UNAUTHORIZED" || error.code === "FORBIDDEN")) await setToken(null);
      setUser(null);
    }
  }, []);

  const openProperty = useCallback((id: string) => setRoute({ name: "detail", id }), []);
  const { base, problem: apiProblem } = useApiBase(locale);
  const saved = new Set(savedIds);

  useEffect(() => {
    if (!user) {
      setSavedIds([]);
      return;
    }
    let live = true;
    async function loadFavorites() {
      const ids: string[] = [];
      let page = 1;
      let pageCount = 1;
      while (page <= pageCount && page <= 4) {
        const data = await api<{ items: { id: string }[]; pageCount: number }>(`/api/favorites?page=${page}`);
        ids.push(...data.items.map((item) => item.id));
        pageCount = data.pageCount || 1;
        page += 1;
      }
      if (live) setSavedIds(ids);
    }
    loadFavorites().catch(() => undefined);
    return () => { live = false; };
  }, [user, locale]);

  async function toggleSaved(id: string): Promise<boolean | null> {
    if (!user) {
      setRoute(null);
      setTab("profile");
      return null;
    }
    try {
      const data = await api<{ saved: boolean }>("/api/favorites", { method: "POST", body: { propertyId: id } });
      setSavedIds((current) => data.saved ? [...new Set([...current, id])] : current.filter((item) => item !== id));
      return data.saved;
    } catch {
      return null;
    }
  }

  function openBanner(link: string) {
    const property = link.match(/\/property\/([^/?#]+)/i)?.[1];
    const slug = property ? decodeURIComponent(property) : propertySlugFromUrl(link);
    if (slug) {
      setRoute({ name: "detail", id: slug });
      return;
    }
    const business = link.match(/\/business\/([^/?#]+)/i)?.[1];
    if (business) {
      setRoute({ name: "business", id: decodeURIComponent(business) });
      return;
    }
    const offer = link.match(/\/offers\/([^/?#]+)/i)?.[1];
    if (offer) {
      setRoute({ name: "post", id: decodeURIComponent(offer) });
      return;
    }
    if (/^https?:\/\//i.test(link)) void Linking.openURL(link);
    else if (link.startsWith("/") && base) void Linking.openURL(`${base}${link}`);
  }

  useEffect(() => {
    Promise.all([
      api<{ settings: Settings }>("/api/settings").then((data) => setSettings(data.settings)).catch(() => undefined),
      SecureStore.getItemAsync("ks_locale").then((value) => { if (value === "en" || value === "ne") setLocale(value); }).catch(() => undefined),
      SecureStore.getItemAsync("ks_onboarded").then((value) => setIntro(value !== "1")).catch(() => setIntro(true)),
      refreshUser(),
    ]).finally(() => setReady(true));
  }, [refreshUser]);

  useEffect(() => {
    if (Platform.OS !== "android") return;
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      const next = routeAfterHardwareBack(route?.name);
      if (next === "exit") return false;
      setRoute(next === "inquiries" ? { name: "inquiries" } : null);
      return true;
    });
    return () => subscription.remove();
  }, [route]);

  useEffect(() => {
    function open(url: string | null | undefined) {
      const slug = propertySlugFromUrl(url);
      if (slug) setRoute({ name: "detail", id: slug });
    }
    Linking.getInitialURL().then(open).catch(() => undefined);
    const subscription = Linking.addEventListener("url", (event) => open(event.url));
    return () => subscription.remove();
  }, []);

  setApiLocale(locale);

  function applyLocale(value: Locale) {
    setLocale(value);
    setApiLocale(value);
    void SecureStore.setItemAsync("ks_locale", value);
    if (!user) return;
    void api<{ account: { name: string; phone: string; whatsapp: string; address: string; bio: string; contactPreference: string; marketingEmail: boolean } }>("/api/account")
      .then((data) => api("/api/account", { method: "PATCH", body: { ...data.account, locale: value } }))
      .catch(() => undefined);
  }

  if (!ready) {
    return (
      <SafeAreaView style={styles.splash}>
        <BrandMark size={72} />
        <Text style={styles.h1}>KhojSewa</Text>
        <ActivityIndicator color={theme.brand} />
      </SafeAreaView>
    );
  }

  if (intro) {
    return <SafeAreaView style={styles.screen}><Onboarding locale={locale} onDone={() => setIntro(false)} /></SafeAreaView>;
  }

  return (
    <LocaleProvider locale={locale}>
    <SafeAreaView style={styles.screen}>
      <StatusBar style="dark" />
      {apiProblem ? <Text style={styles.error}>{apiProblem}</Text> : null}
      <KeyboardAvoidingView style={styles.body} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        {route?.name === "detail" && <PropertyDetail id={route.id} locale={locale} signedIn={Boolean(user)} onBack={() => setRoute(null)} onNeedLogin={() => { setRoute(null); setTab("profile"); }} onSaved={(id, next) => setSavedIds((current) => next ? [...new Set([...current, id])] : current.filter((item) => item !== id))} />}
        {route?.name === "business" && <BusinessView id={route.id} locale={locale} onBack={() => setRoute(null)} />}
        {route?.name === "post" && <PostView id={route.id} locale={locale} onBack={() => setRoute(null)} onBusiness={(id) => setRoute({ name: "business", id })} />}
        {route?.name === "categories" && <CategoryList locale={locale} onBack={() => setRoute(null)} onPick={(category) => { setFilters({ category: category.slug, categoryLabel: locale === "en" ? category.nameEn || category.nameNe : category.nameNe, cityId: "", cityLabel: "", kind: category.defaultType === "SALE" ? "SALE" : "RENT", q: "" }); setRoute(null); setTab("explore"); }} />}
        {route?.name === "cities" && <CityList locale={locale} onBack={() => setRoute(null)} onPick={(city) => { setFilters({ category: "", categoryLabel: "", cityId: city.id, cityLabel: locale === "en" ? city.name : city.nameNe || city.name, kind: "", q: "" }); setRoute(null); setTab("explore"); }} />}
        {route?.name === "inquiries" && <InquiryList locale={locale} onBack={() => setRoute(null)} onOpen={(id) => setRoute({ name: "thread", id })} />}
        {route?.name === "thread" && <InquiryThreadView id={route.id} locale={locale} onBack={() => setRoute({ name: "inquiries" })} />}
        {route?.name === "notices" && <NoticeList locale={locale} onBack={() => setRoute(null)} />}
        {route?.name === "requests" && <RequestList locale={locale} onBack={() => setRoute(null)} />}
        {route?.name === "account" && <AccountScreen locale={locale} onBack={() => setRoute(null)} onLocale={applyLocale} />}
        {route?.name === "forgot" && <ForgotScreen locale={locale} onBack={() => setRoute(null)} />}
        {!route && tab === "home" && <HomeScreen platform={settings.platformName} base={base} savedIds={saved} onOpen={openProperty} onFavorite={(id) => void toggleSaved(id)} onSearch={(q) => { setFilters({ category: "", categoryLabel: "", cityId: "", cityLabel: "", kind: "", q }); setTab("explore"); }} onBrowse={(kind) => { setFilters({ category: "", categoryLabel: "", cityId: "", cityLabel: "", kind, q: "" }); setTab("explore"); }} onCities={() => setRoute({ name: "cities" })} onCity={(city) => { setFilters({ category: "", categoryLabel: "", cityId: city.id, cityLabel: locale === "en" ? city.name : city.nameNe || city.name, kind: "", q: "" }); setTab("explore"); }} onCategory={(category) => { setFilters({ category: category.slug, categoryLabel: locale === "en" ? category.nameEn || category.nameNe : category.nameNe, cityId: "", cityLabel: "", kind: category.defaultType === "SALE" ? "SALE" : "RENT", q: "" }); setTab("explore"); }} onBusiness={(id) => setRoute({ name: "business", id })} onOffer={(id) => setRoute({ name: "post", id })} onBanner={openBanner} />}
        {!route && tab === "explore" && <SearchScreen key={`${filters.kind}|${filters.q}|${filters.category}|${filters.cityId}|${filters.categoryLabel}|${filters.cityLabel}`} initialKind={filters.kind} initialQuery={filters.q} initialCategory={filters.category} categoryLabel={filters.categoryLabel} initialCity={filters.cityId} cityLabel={filters.cityLabel} base={base} savedIds={saved} onOpen={openProperty} onFavorite={(id) => void toggleSaved(id)} onOpenBusiness={(id) => setRoute({ name: "business", id })} onClear={() => setFilters((current) => ({ ...current, category: "", categoryLabel: "", cityId: "", cityLabel: "", q: "" }))} />}
        {!route && tab === "add" && <Add user={user} settings={settings} onNeedLogin={() => setTab("profile")} />}
        {!route && tab === "saved" && <Saved user={user} base={base} onNeedLogin={() => setTab("profile")} onOpen={openProperty} onFavorite={toggleSaved} />}
        {!route && tab === "profile" && <Profile user={user} settings={settings} onChange={refreshUser} onRoute={setRoute} onLocale={applyLocale} />}
      </KeyboardAvoidingView>
      <Dock tab={tab} route={route} onTab={(next) => { setRoute(null); setTab(next); }} />
    </SafeAreaView>
    </LocaleProvider>
  );
}

function Dock({ tab, route, onTab }: { tab: Tab; route: Route; onTab: (tab: Tab) => void }) {
  const copy = useCopy();
  const labels: Record<Tab, string> = { home: copy.home, explore: copy.explore, add: copy.add, saved: copy.saved, profile: copy.profile };
  return (
    <View style={styles.dock}>
      {tabIds.map((item) => (
        <Pressable key={item} style={[styles.dockItem, tab === item && !route && styles.dockOn]} onPress={() => onTab(item)}>
          <Text style={[styles.dockText, tab === item && !route && styles.dockTextOn]}>{labels[item]}</Text>
        </Pressable>
      ))}
    </View>
  );
}

function Add({ user, settings, onNeedLogin }: { user: User | null; settings: Settings; onNeedLogin: () => void }) {
  const copy = useCopy();
  const [mode, setMode] = useState<AddMode>("menu");
  if (!user && mode !== "video") {
    return (
      <View style={styles.pad}>
        <Text style={styles.h1}>{copy.addTitle}</Text>
        <Text style={styles.muted}>{copy.addGuest}</Text>
        <Pressable style={styles.button} onPress={onNeedLogin}><Text style={styles.buttonText}>{copy.login}</Text></Pressable>
        <Pressable style={styles.secondary} onPress={() => setMode("video")}><Text>{copy.videoPrice} · {settings.currency} {settings.videoPrice}</Text></Pressable>
      </View>
    );
  }
  if (mode === "menu") {
    return (
      <View style={styles.pad}>
        <Text style={styles.h1}>{copy.whatAdd}</Text>
        <Pressable style={styles.button} onPress={() => setMode("property")}><Text style={styles.buttonText}>{copy.propertyListing}</Text></Pressable>
        <Pressable style={styles.button} onPress={() => setMode("business")}><Text style={styles.buttonText}>{copy.registerBusiness}</Text></Pressable>
        <Pressable style={styles.button} onPress={() => setMode("promotion")}><Text style={styles.buttonText}>{copy.promotion}</Text></Pressable>
        <Pressable style={styles.secondary} onPress={() => setMode("video")}><Text>{copy.videoPrice} · {settings.currency} {settings.videoPrice}</Text></Pressable>
      </View>
    );
  }
  return (
    <ScrollView contentContainerStyle={styles.pad} keyboardShouldPersistTaps="handled">
      <Pressable onPress={() => setMode("menu")}><Text style={styles.link}>{copy.back}</Text></Pressable>
      {mode === "property" && <PropertyForm />}
      {mode === "business" && <BusinessForm />}
      {mode === "promotion" && <PromotionForm />}
      {mode === "video" && <VideoForm settings={settings} />}
    </ScrollView>
  );
}

function PropertyForm() {
  const copy = useCopy();
  const locale = useLocale();
  const [categories, setCategories] = useState<Category[]>([]);
  const [title, setTitle] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [listingType, setListingType] = useState<"RENT" | "SALE">("RENT");
  const [price, setPrice] = useState("");
  const [description, setDescription] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [good, setGood] = useState(false);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    api<{ categories: Category[] }>("/api/categories").then((data) => {
      setCategories(data.categories);
      setCategoryId(data.categories[0]?.id || "");
    }).catch((reason) => setMessage(reason instanceof Error ? reason.message : copy.serverDown));
  }, [copy.serverDown]);

  async function submit() {
    const problem = propertyProblem({ title, description, price, ownerName, contactPhone, categoryId });
    if (problem) {
      setGood(false);
      setMessage(fieldNote(copy, problem));
      return;
    }
    setPending(true);
    setMessage("");
    try {
      const created = await api<{ property: { id: string; status: string } }>("/api/properties", {
        method: "POST",
        body: { title, categoryId, listingType, description, price: Number(price), ownerName, contactPhone, intent: "submit", negotiable: false },
      });
      if (photo) {
        const form = new FormData();
        form.append("files", { uri: photo, name: "photo.jpg", type: "image/jpeg" } as unknown as Blob);
        form.append("coverIndex", "0");
        await api(`/api/properties/${created.property.id}/media`, { method: "POST", form });
      }
      setGood(true);
      setMessage(`${copy.sentStatus}: ${statusLabel(created.property.status, locale)}`);
    } catch (reason) {
      setGood(false);
      setMessage(reason instanceof ApiError ? reason.message : copy.couldNotSend);
    } finally {
      setPending(false);
    }
  }

  return (
    <View>
      <Text style={styles.h2}>{copy.newProperty}</Text>
      <Field value={title} onChange={setTitle} placeholder={copy.title} />
      <View style={styles.row}>{categories.map((item) => (
        <Pressable key={item.id} style={[styles.chip, categoryId === item.id && styles.chipOn]} onPress={() => setCategoryId(item.id)}>
          <Text style={categoryId === item.id ? styles.chipTextOn : styles.chipText}>{locale === "en" ? item.nameEn || item.nameNe : item.nameNe}</Text>
        </Pressable>
      ))}</View>
      <View style={styles.row}>
        <Pressable style={[styles.chip, listingType === "RENT" && styles.chipOn]} onPress={() => setListingType("RENT")}><Text style={listingType === "RENT" ? styles.chipTextOn : styles.chipText}>{copy.rent}</Text></Pressable>
        <Pressable style={[styles.chip, listingType === "SALE" && styles.chipOn]} onPress={() => setListingType("SALE")}><Text style={listingType === "SALE" ? styles.chipTextOn : styles.chipText}>{copy.sale}</Text></Pressable>
      </View>
      <Field value={price} onChange={setPrice} placeholder={copy.price} keyboard="numeric" />
      <Field value={description} onChange={setDescription} placeholder={copy.description} multiline />
      <Field value={ownerName} onChange={setOwnerName} placeholder={copy.owner} />
      <Field value={contactPhone} onChange={setContactPhone} placeholder={copy.phone} keyboard="phone-pad" />
      <Pressable style={styles.secondary} onPress={async () => {
        const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.7 });
        if (!result.canceled) setPhoto(result.assets[0]?.uri || null);
      }}><Text>{photo ? copy.photoPicked : copy.pickPhoto}</Text></Pressable>
      <Text style={styles.muted}>{copy.photoSize}</Text>
      {photo ? <Image source={{ uri: photo }} style={styles.preview} /> : null}
      {message ? <Note kind={good ? "ok" : "error"}>{message}</Note> : null}
      <Pressable style={styles.button} disabled={pending} onPress={() => void submit()}><Text style={styles.buttonText}>{pending ? copy.sending : copy.submitReview}</Text></Pressable>
    </View>
  );
}

function BusinessForm() {
  const copy = useCopy();
  const locale = useLocale();
  const [categories, setCategories] = useState<Category[]>([]);
  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [description, setDescription] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [good, setGood] = useState(false);
  const [pending, setPending] = useState(false);
  useEffect(() => {
    api<{ categories: Category[] }>("/api/categories?kind=business").then((data) => {
      setCategories(data.categories);
      setCategoryId(data.categories[0]?.id || "");
    }).catch((reason) => setMessage(reason instanceof Error ? reason.message : copy.serverDown));
  }, [copy.serverDown]);
  async function submit() {
    if (name.trim().length < 2) { setGood(false); setMessage(fieldNote(copy, "name")); return; }
    if (!categoryId) { setGood(false); setMessage(fieldNote(copy, "category")); return; }
    if (textProblem(description, 20)) { setGood(false); setMessage(fieldNote(copy, "description")); return; }
    if (phone.trim().length < 7) { setGood(false); setMessage(fieldNote(copy, "phone")); return; }
    setPending(true);
    setMessage("");
    try {
      const data = await api<{ business: { status: string } }>("/api/businesses", { method: "POST", body: { name, categoryId, description, phone, intent: "submit" } });
      setGood(true);
      setMessage(`${copy.businessSent}: ${statusLabel(data.business.status, locale)}`);
    } catch (reason) {
      setGood(false);
      setMessage(reason instanceof ApiError ? reason.message : copy.couldNotSend);
    } finally {
      setPending(false);
    }
  }
  return (
    <View>
      <Text style={styles.h2}>{copy.registerBusiness}</Text>
      <Field value={name} onChange={setName} placeholder={copy.businessName} />
      <View style={styles.row}>{categories.map((item) => (
        <Pressable key={item.id} style={[styles.chip, categoryId === item.id && styles.chipOn]} onPress={() => setCategoryId(item.id)}>
          <Text style={categoryId === item.id ? styles.chipTextOn : styles.chipText}>{locale === "en" ? item.nameEn || item.nameNe : item.nameNe}</Text>
        </Pressable>
      ))}</View>
      <Field value={description} onChange={setDescription} placeholder={copy.details} multiline />
      <Field value={phone} onChange={setPhone} placeholder={copy.phone} keyboard="phone-pad" />
      {message ? <Note kind={good ? "ok" : "error"}>{message}</Note> : null}
      <Btn label={pending ? copy.sending : copy.submit} disabled={pending} onPress={() => void submit()} />
    </View>
  );
}

function PromotionForm() {
  const copy = useCopy();
  const locale = useLocale();
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [businessId, setBusinessId] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [message, setMessage] = useState("");
  const [good, setGood] = useState(false);
  const [pending, setPending] = useState(false);
  useEffect(() => {
    api<{ items: Business[] }>("/api/businesses?mine=1").then((data) => {
      setBusinesses(data.items);
      setBusinessId(data.items[0]?.id || "");
    }).catch((reason) => setMessage(reason instanceof Error ? reason.message : copy.serverDown));
  }, [copy.serverDown]);
  async function submit() {
    if (title.trim().length < 5) { setGood(false); setMessage(fieldNote(copy, "title")); return; }
    if (textProblem(description, 10)) { setGood(false); setMessage(fieldNote(copy, "description")); return; }
    setPending(true);
    setMessage("");
    try {
      const data = await api<{ post: { status: string } }>("/api/posts", { method: "POST", body: { businessId, type: "SPECIAL_OFFER", title, description, intent: "submit" } });
      setGood(true);
      setMessage(`${copy.promoSent}: ${statusLabel(data.post.status, locale)}`);
    } catch (reason) {
      setGood(false);
      setMessage(reason instanceof ApiError ? reason.message : copy.couldNotSend);
    } finally {
      setPending(false);
    }
  }
  return (
    <View>
      <Text style={styles.h2}>{copy.promotion}</Text>
      {!businesses.length && <Text style={styles.muted}>{copy.needBusiness}</Text>}
      {businesses.map((item) => (
        <Pressable key={item.id} style={[styles.chip, businessId === item.id && styles.chipOn]} onPress={() => setBusinessId(item.id)}>
          <Text>{item.name} · {statusLabel(item.status, locale)}</Text>
        </Pressable>
      ))}
      <Field value={title} onChange={setTitle} placeholder={copy.title} />
      <Field value={description} onChange={setDescription} placeholder={copy.details} multiline />
      {message ? <Note kind={good ? "ok" : "error"}>{message}</Note> : null}
      <Btn label={pending ? copy.sending : copy.submit} disabled={!businessId || pending} onPress={() => void submit()} />
    </View>
  );
}

function VideoForm({ settings }: { settings: Settings }) {
  const copy = useCopy();
  const [businessName, setBusinessName] = useState("");
  const [contactName, setContactName] = useState("");
  const [phone, setPhone] = useState("");
  const [category, setCategory] = useState("");
  const [location, setLocation] = useState("");
  const [offering, setOffering] = useState("");
  const [message, setMessage] = useState("");
  const [good, setGood] = useState(false);
  const [pending, setPending] = useState(false);
  async function submit() {
    if (businessName.trim().length < 2 || contactName.trim().length < 2) { setGood(false); setMessage(fieldNote(copy, "name")); return; }
    if (phone.trim().length < 7) { setGood(false); setMessage(fieldNote(copy, "phone")); return; }
    if (category.trim().length < 2) { setGood(false); setMessage(fieldNote(copy, "category")); return; }
    if (location.trim().length < 2 || offering.trim().length < 10) { setGood(false); setMessage(fieldNote(copy, "description")); return; }
    setPending(true);
    setMessage("");
    const form = new FormData();
    form.append("businessName", businessName);
    form.append("contactName", contactName);
    form.append("phone", phone);
    form.append("category", category);
    form.append("location", location);
    form.append("offering", offering);
    try {
      const data = await api<{ request: { requestCode: string } }>("/api/content-requests", { method: "POST", form });
      setGood(true);
      setMessage(`${copy.requestWord} ${data.request.requestCode} ${copy.videoSent}`);
    } catch (reason) {
      setGood(false);
      setMessage(reason instanceof ApiError ? reason.message : copy.couldNotSend);
    } finally {
      setPending(false);
    }
  }
  return (
    <View>
      <Text style={styles.h2}>{copy.videoTitle}</Text>
      <Text style={styles.muted}>{copy.videoLead} {settings.currency} {settings.videoPrice}. {copy.videoPay}</Text>
      <Field value={businessName} onChange={setBusinessName} placeholder={copy.businessName} />
      <Field value={contactName} onChange={setContactName} placeholder={copy.contactPerson} />
      <Field value={phone} onChange={setPhone} placeholder={copy.phone} keyboard="phone-pad" />
      <Field value={category} onChange={setCategory} placeholder={copy.category} />
      <Field value={location} onChange={setLocation} placeholder={copy.place} />
      <Field value={offering} onChange={setOffering} placeholder={copy.offering} multiline />
      {message ? <Note kind={good ? "ok" : "error"}>{message}</Note> : null}
      <Btn label={pending ? copy.sending : copy.submit} disabled={pending} onPress={() => void submit()} />
    </View>
  );
}

function Saved({ user, base, onNeedLogin, onOpen, onFavorite }: { user: User | null; base: string; onNeedLogin: () => void; onOpen: (id: string) => void; onFavorite: (id: string) => Promise<boolean | null> }) {
  const copy = useCopy();
  const locale = useLocale();
  const [items, setItems] = useState<Property[]>([]);
  const [page, setPage] = useState(1);
  const [pageCount, setPageCount] = useState(1);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  useEffect(() => { setPage(1); }, [user, locale]);
  useEffect(() => {
    if (!user) return;
    let live = true;
    setLoading(true);
    api<{ items: Property[]; pageCount: number }>(`/api/favorites?page=${page}`).then((data) => {
      if (!live) return;
      setItems((current) => page === 1 ? data.items : [...current, ...data.items.filter((item) => !current.some((row) => row.id === item.id))]);
      setPageCount(data.pageCount || 1);
      setError("");
    }).catch((reason) => { if (live) setError(reason instanceof Error ? reason.message : copy.serverDown); }).finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [user, locale, page, copy.serverDown]);
  if (!user) return <View style={styles.pad}><Muted>{copy.savedLogin}</Muted><Btn label={copy.login} onPress={onNeedLogin} /></View>;
  return (
    <FlatList
      data={items}
      keyExtractor={(item) => item.id}
      contentContainerStyle={styles.pad}
      ListHeaderComponent={loading && page === 1 ? <Loading label={copy.loading} /> : error ? <Note kind="error">{error}</Note> : undefined}
      ListEmptyComponent={loading ? undefined : <Empty title={copy.noSaved} />}
      renderItem={({ item }) => {
        const city = locale === "en" ? item.city?.name || item.city?.nameNe : item.city?.nameNe || item.city?.name;
        return (
          <PropertyCard
            title={item.title}
            price={priceLabel(item, locale, copy.month)}
            place={[item.areaName, city].filter(Boolean).join(", ")}
            meta={item.listingType === "RENT" ? copy.rent : copy.sale}
            cover={mediaUrl(item.coverUrl, base)}
            sponsored={item.isSponsored ? copy.sponsored : ""}
            saved
            saveLabel={copy.heart}
            onPress={() => onOpen(item.slug || item.id)}
            onFavorite={() => { void onFavorite(item.id).then((next) => { if (next === false) setItems((current) => current.filter((row) => row.id !== item.id)); }); }}
          />
        );
      }}
      ListFooterComponent={page < pageCount ? <BtnSecondary label={copy.more} onPress={() => setPage(page + 1)} /> : undefined}
    />
  );
}

function priceLabel(item: Property, locale: Locale, month: string) {
  try {
    const label = new Intl.NumberFormat(locale === "en" ? "en-NP" : "ne-NP", { style: "currency", currency: item.currency || "NPR", maximumFractionDigits: 0 }).format(item.price);
    return item.listingType === "RENT" ? `${label} ${month}` : label;
  } catch {
    return `${item.currency} ${item.price}`;
  }
}

function Profile({ user, settings, onChange, onRoute, onLocale }: { user: User | null; settings: Settings; onChange: () => Promise<void>; onRoute: (route: Route) => void; onLocale: (locale: Locale) => void }) {
  const copy = useCopy();
  const locale = useLocale();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [mode, setMode] = useState<"login" | "register">("login");
  const [server, setServer] = useState(defaultApiBase());
  const [mine, setMine] = useState<Property[]>([]);
  const [minePage, setMinePage] = useState(1);
  const [minePages, setMinePages] = useState(1);
  const [mineLoading, setMineLoading] = useState(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => { apiBase().then(setServer).catch(() => undefined); }, []);
  useEffect(() => { setMinePage(1); }, [user, locale]);
  useEffect(() => {
    if (!user) return;
    let live = true;
    setMineLoading(true);
    api<{ items: Property[]; pageCount: number }>(`/api/properties?mine=1&page=${minePage}`).then((data) => {
      if (!live) return;
      setMine((current) => minePage === 1 ? data.items : [...current, ...data.items.filter((item) => !current.some((row) => row.id === item.id))]);
      setMinePages(data.pageCount || 1);
      setMessage("");
    }).catch((reason) => { if (live) setMessage(reason instanceof Error ? reason.message : copy.serverDown); }).finally(() => { if (live) setMineLoading(false); });
    return () => { live = false; };
  }, [user, locale, minePage, copy.serverDown]);

  async function submit() {
    const problem = authProblem({ mode, name, email, phone, password });
    if (problem) { setMessage(fieldNote(copy, problem)); return; }
    setPending(true);
    setMessage("");
    try {
      const path = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const body = mode === "login" ? { email, password } : { name, email, phone, password, confirmPassword: password };
      const data = await api<{ token: string }>(path, { method: "POST", body });
      await setToken(data.token);
      await onChange();
    } catch (reason) {
      setMessage(reason instanceof ApiError ? reason.message : copy.loginFailed);
    } finally {
      setPending(false);
    }
  }

  if (!user) {
    return (
      <ScrollView contentContainerStyle={styles.pad} keyboardShouldPersistTaps="handled">
        <LanguageSwitch locale={locale} onLocale={onLocale} />
        <BrandMark />
        <Text style={styles.h1}>{mode === "login" ? copy.login : copy.register}</Text>
        {mode === "register" && <Field value={name} onChange={setName} placeholder={copy.fullName} />}
        <Field value={email} onChange={setEmail} placeholder={copy.email} keyboard="email-address" />
        {mode === "register" && <Field value={phone} onChange={setPhone} placeholder={copy.phone} keyboard="phone-pad" />}
        <Field value={password} onChange={setPassword} placeholder={copy.password} secure locale={locale} />
        {mode === "register" ? <Muted>{copy.passwordHint}</Muted> : null}
        {message ? <Note kind="error">{message}</Note> : null}
        <Btn label={pending ? copy.sending : mode === "login" ? copy.loginAction : copy.registerAction} disabled={pending} onPress={() => void submit()} />
        <Pressable onPress={() => setMode(mode === "login" ? "register" : "login")}><Text style={styles.link}>{mode === "login" ? copy.newAccount : copy.haveAccount}</Text></Pressable>
        <Pressable onPress={() => onRoute({ name: "forgot" })}><Text style={styles.link}>{copy.forgot}</Text></Pressable>
        {__DEV__ ? (
          <View style={styles.pad}>
            <Text style={styles.h2}>{copy.server}</Text>
            <Field value={server} onChange={setServer} placeholder={defaultApiBase() || copy.server} />
            <Pressable style={styles.secondary} onPress={() => void setApiBase(server)}><Text>{copy.saveServer}</Text></Pressable>
          </View>
        ) : null}
      </ScrollView>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.pad} keyboardShouldPersistTaps="handled">
      <Text style={styles.kicker}>{copy.dashboard}</Text>
      <Text style={styles.h1}>{user.name}</Text>
      <Text style={styles.muted}>{user.email}</Text>
      <Text style={styles.muted}>{roleLabel(user.role, locale)} · {settings.platformName}</Text>
      <LanguageSwitch locale={locale} onLocale={onLocale} />
      <View style={styles.menu}>
        <Pressable style={styles.tile} onPress={() => onRoute({ name: "inquiries" })}><Text style={styles.cardTitle}>{copy.inquiries}</Text></Pressable>
        <Pressable style={styles.tile} onPress={() => onRoute({ name: "notices" })}><Text style={styles.cardTitle}>{copy.notices}</Text></Pressable>
        <Pressable style={styles.tile} onPress={() => onRoute({ name: "requests" })}><Text style={styles.cardTitle}>{copy.videos}</Text></Pressable>
        <Pressable style={styles.tile} onPress={() => onRoute({ name: "account" })}><Text style={styles.cardTitle}>{copy.account}</Text></Pressable>
      </View>
      <Text style={styles.h2}>{copy.myProperties}</Text>
      {mineLoading && minePage === 1 ? <Loading label={copy.loading} /> : null}
      {message ? <Note kind="error">{message}</Note> : null}
      {mine.length ? mine.map((item) => (
        <Pressable key={item.id} style={styles.card} onPress={() => onRoute({ name: "detail", id: item.slug || item.id })}>
          <Text style={styles.cardTitle}>{item.title}</Text>
          <Text style={styles.muted}>{statusLabel(item.status, locale)}{item.rejectionReason ? ` · ${item.rejectionReason}` : ""}</Text>
        </Pressable>
      )) : mineLoading ? null : <Muted>{copy.noMine}</Muted>}
      {minePage < minePages ? <BtnSecondary label={copy.more} onPress={() => setMinePage(minePage + 1)} /> : null}
      <BtnSecondary label={copy.logout} onPress={() => { void setToken(null).then(() => onChange()); }} />
    </ScrollView>
  );
}

function LanguageSwitch({ locale, onLocale }: { locale: Locale; onLocale: (locale: Locale) => void }) {
  const copy = useCopy();
  return (
    <View style={styles.row}>
      <Text style={styles.muted}>{copy.language}</Text>
      <Pressable style={[styles.chip, locale === "ne" && styles.chipOn]} onPress={() => onLocale("ne")}><Text style={locale === "ne" ? styles.chipTextOn : styles.chipText}>नेपाली</Text></Pressable>
      <Pressable style={[styles.chip, locale === "en" && styles.chipOn]} onPress={() => onLocale("en")}><Text style={locale === "en" ? styles.chipTextOn : styles.chipText}>English</Text></Pressable>
    </View>
  );
}

async function registerPush() {
  try {
    const current = await Notifications.getPermissionsAsync();
    const granted = current.granted || (await Notifications.requestPermissionsAsync()).granted;
    if (!granted) return;
    const token = await Notifications.getExpoPushTokenAsync();
    await api("/api/devices", { method: "POST", body: { token: token.data, platform: "expo" } });
  } catch {
    // Push stays optional until an Expo project id and access token exist.
  }
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.bg },
  splash: { flex: 1, backgroundColor: theme.bg, alignItems: "center", justifyContent: "center", gap: 12 },
  body: { flex: 1 },
  flex: { flex: 1 },
  pad: { padding: theme.pad, gap: theme.gap, paddingBottom: 28 },
  kicker: { color: theme.brand, letterSpacing: 0.4, fontSize: 12, fontWeight: "800" },
  h1: { fontSize: 28, fontWeight: "800", color: theme.ink },
  h2: { marginTop: 12, fontSize: 18, fontWeight: "800", color: theme.ink },
  muted: { color: theme.muted, lineHeight: 20 },
  error: { color: theme.danger },
  link: { color: theme.brand, marginVertical: 8, fontWeight: "700", minHeight: theme.touch, textAlignVertical: "center" },
  card: { backgroundColor: theme.card, borderRadius: theme.radius, padding: 14, borderWidth: 1, borderColor: theme.line, marginBottom: 8 },
  cardTitle: { fontSize: 16, fontWeight: "700", color: theme.ink },
  sponsored: { marginTop: 6, alignSelf: "flex-start", backgroundColor: theme.accent, color: theme.accentInk, borderRadius: 99, overflow: "hidden", paddingHorizontal: 8, paddingVertical: 2, fontSize: 12, fontWeight: "800" },
  input: { backgroundColor: theme.card, borderWidth: 1, borderColor: theme.line, borderRadius: 14, paddingHorizontal: 12, minHeight: theme.touch, color: theme.ink },
  button: { backgroundColor: theme.brand, borderRadius: 999, paddingVertical: 12, alignItems: "center", marginTop: 8, minHeight: theme.touch },
  buttonText: { color: theme.brandInk, fontWeight: "700" },
  secondary: { borderWidth: 1, borderColor: theme.line, borderRadius: 999, paddingVertical: 12, alignItems: "center", marginTop: 8, backgroundColor: theme.card, minHeight: theme.touch },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  menu: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  tile: { width: "48%", minHeight: 76, borderRadius: 16, backgroundColor: theme.card, borderWidth: 1, borderColor: theme.line, padding: 12, justifyContent: "center" },
  chip: { borderRadius: 999, minHeight: 36, paddingHorizontal: 12, alignItems: "center", justifyContent: "center", backgroundColor: theme.card, borderWidth: 1, borderColor: theme.line },
  chipOn: { backgroundColor: theme.brand, borderColor: theme.brand },
  chipText: { color: theme.ink, fontWeight: "600" },
  chipTextOn: { color: theme.brandInk, fontWeight: "700" },
  preview: { width: "100%", aspectRatio: 4 / 3, borderRadius: 16, marginTop: 8, backgroundColor: theme.line },
  dock: { flexDirection: "row", borderTopWidth: 1, borderTopColor: theme.line, backgroundColor: theme.card, paddingVertical: 6, paddingHorizontal: 6 },
  dockItem: { flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: 8, borderRadius: 12, minHeight: theme.touch },
  dockOn: { backgroundColor: "#e7f4f1" },
  dockText: { fontSize: 11, color: theme.muted, textAlign: "center" },
  dockTextOn: { color: theme.brand, fontWeight: "800" },
});
