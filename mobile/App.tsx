import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, FlatList, Image, Linking, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import * as ImagePicker from "expo-image-picker";
import * as Notifications from "expo-notifications";
import * as SecureStore from "expo-secure-store";
import { ApiError, api, apiBase, defaultApiBase, getToken, setApiBase, setToken } from "./src/api";
import { AccountScreen, CategoryList, CityList, ForgotScreen, InquiryList, InquiryThreadView, NoticeList, Onboarding, PropertyDetail, RequestList, type Locale } from "./src/screens";

type Tab = "home" | "explore" | "add" | "saved" | "profile";
type AddMode = "menu" | "property" | "business" | "promotion" | "video";

type Property = {
  id: string;
  slug?: string;
  title: string;
  price: number;
  currency: string;
  listingType: string;
  status?: string;
  areaName?: string | null;
  city?: { nameNe: string } | null;
  coverUrl?: string | null;
  isSponsored?: boolean;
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
  | null;
type Business = { id: string; name: string; status?: string; category?: { nameNe: string } | null };
type Post = { id: string; title: string; type: string; status?: string };
type Category = { id: string; nameNe: string };
type User = { id: string; name: string; email: string; role: string };
type Settings = { platformName: string; currency: string; videoPrice: number };

const tabs: { id: Tab; label: string }[] = [
  { id: "home", label: "गृह" },
  { id: "explore", label: "खोज" },
  { id: "add", label: "थप्नुहोस्" },
  { id: "saved", label: "सुरक्षित" },
  { id: "profile", label: "प्रोफाइल" },
];

export default function App() {
  const [tab, setTab] = useState<Tab>("home");
  const [route, setRoute] = useState<Route>(null);
  const [locale, setLocale] = useState<Locale>("ne");
  const [intro, setIntro] = useState(false);
  const [filters, setFilters] = useState({ category: "", cityId: "", kind: "RENT" as "RENT" | "SALE" });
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
      setUser(data.user);
      if (data.user) void registerPush();
    } catch {
      await setToken(null);
      setUser(null);
    }
  }, []);

  const openProperty = useCallback((id: string) => setRoute({ name: "detail", id }), []);

  useEffect(() => {
    Promise.all([
      api<{ settings: Settings }>("/api/settings").then((data) => setSettings(data.settings)).catch(() => undefined),
      SecureStore.getItemAsync("ks_locale").then((value) => { if (value === "en" || value === "ne") setLocale(value); }).catch(() => undefined),
      SecureStore.getItemAsync("ks_onboarded").then((value) => setIntro(value !== "1")).catch(() => setIntro(true)),
      refreshUser(),
    ]).finally(() => setReady(true));
  }, [refreshUser]);

  useEffect(() => {
    function open(url: string | null | undefined) {
      const match = url?.match(/property\/([^/?#]+)/);
      if (match?.[1]) setRoute({ name: "detail", id: decodeURIComponent(match[1]) });
    }
    Linking.getInitialURL().then(open).catch(() => undefined);
    const subscription = Linking.addEventListener("url", (event) => open(event.url));
    return () => subscription.remove();
  }, []);

  if (!ready) {
    return (
      <SafeAreaView style={styles.splash}>
        <Text style={styles.kicker}>KhojSewa</Text>
        <Text style={styles.h1}>KhojSewa</Text>
        <ActivityIndicator color="#0f5c56" />
      </SafeAreaView>
    );
  }

  if (intro) {
    return <SafeAreaView style={styles.screen}><Onboarding locale={locale} onDone={() => setIntro(false)} /></SafeAreaView>;
  }

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar style="dark" />
      <View style={styles.body}>
        {route?.name === "detail" && <PropertyDetail id={route.id} locale={locale} signedIn={Boolean(user)} onBack={() => setRoute(null)} onNeedLogin={() => { setRoute(null); setTab("profile"); }} />}
        {route?.name === "categories" && <CategoryList locale={locale} onBack={() => setRoute(null)} onPick={(category) => { setFilters({ category: category.slug, cityId: "", kind: category.defaultType === "SALE" ? "SALE" : "RENT" }); setRoute(null); setTab("explore"); }} />}
        {route?.name === "cities" && <CityList locale={locale} onBack={() => setRoute(null)} onPick={(city) => { setFilters({ category: "", cityId: city.id, kind: "RENT" }); setRoute(null); setTab("explore"); }} />}
        {route?.name === "inquiries" && <InquiryList locale={locale} onBack={() => setRoute(null)} onOpen={(id) => setRoute({ name: "thread", id })} />}
        {route?.name === "thread" && <InquiryThreadView id={route.id} locale={locale} onBack={() => setRoute({ name: "inquiries" })} />}
        {route?.name === "notices" && <NoticeList locale={locale} onBack={() => setRoute(null)} />}
        {route?.name === "requests" && <RequestList locale={locale} onBack={() => setRoute(null)} />}
        {route?.name === "account" && <AccountScreen locale={locale} onBack={() => setRoute(null)} onLocale={(value) => { setLocale(value); void SecureStore.setItemAsync("ks_locale", value); }} />}
        {route?.name === "forgot" && <ForgotScreen locale={locale} onBack={() => setRoute(null)} />}
        {!route && tab === "home" && <Home settings={settings} onOpen={openProperty} onCategories={() => setRoute({ name: "categories" })} onCities={() => setRoute({ name: "cities" })} />}
        {!route && tab === "explore" && <Explore category={filters.category} cityId={filters.cityId} initialKind={filters.kind} onOpen={openProperty} />}
        {!route && tab === "add" && <Add user={user} settings={settings} onNeedLogin={() => setTab("profile")} />}
        {!route && tab === "saved" && <Saved user={user} onNeedLogin={() => setTab("profile")} onOpen={openProperty} />}
        {!route && tab === "profile" && <Profile user={user} settings={settings} locale={locale} onChange={refreshUser} onRoute={setRoute} />}
      </View>
      <View style={styles.dock}>
        {tabs.map((item) => (
          <Pressable key={item.id} style={[styles.dockItem, tab === item.id && !route && styles.dockOn]} onPress={() => { setRoute(null); setTab(item.id); }}>
            <Text style={[styles.dockText, tab === item.id && styles.dockTextOn]}>{item.label}</Text>
          </Pressable>
        ))}
      </View>
    </SafeAreaView>
  );
}

function Home({ settings, onOpen, onCategories, onCities }: { settings: Settings; onOpen: (id: string) => void; onCategories: () => void; onCities: () => void }) {
  const [items, setItems] = useState<Property[]>([]);
  const [offers, setOffers] = useState<Post[]>([]);
  const [error, setError] = useState("");
  useEffect(() => {
    Promise.all([
      api<{ items: Property[] }>("/api/properties?page=1"),
      api<{ items: Post[] }>("/api/posts?page=1"),
    ]).then(([properties, posts]) => {
      setItems(properties.items);
      setOffers(posts.items);
    }).catch((reason) => setError(reason instanceof Error ? reason.message : "सर्भर जोडिएन"));
  }, []);
  return (
    <ScrollView contentContainerStyle={styles.pad}>
      <Text style={styles.kicker}>{settings.platformName}</Text>
      <Text style={styles.h1}>आफ्नो ठाउँ भेट्नुहोस्।</Text>
      <Text style={styles.muted}>सम्पत्ति, स्थानीय व्यवसाय र अफर यही एपबाट।</Text>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <View style={styles.row}>
        <Pressable style={styles.chip} onPress={onCategories}><Text style={styles.chipText}>श्रेणी</Text></Pressable>
        <Pressable style={styles.chip} onPress={onCities}><Text style={styles.chipText}>शहर</Text></Pressable>
      </View>
      <Text style={styles.h2}>भर्खरैका सम्पत्ति</Text>
      {items.length ? items.slice(0, 6).map((item) => <PropertyRow key={item.id} item={item} onOpen={onOpen} />) : <Text style={styles.muted}>स्वीकृत सम्पत्ति अहिले छैन।</Text>}
      <Text style={styles.h2}>अफर</Text>
      {offers.length ? offers.slice(0, 6).map((item) => <Text key={item.id} style={styles.cardTitle}>{item.title}</Text>) : <Text style={styles.muted}>सक्रिय अफर छैन।</Text>}
    </ScrollView>
  );
}

function Explore({ onOpen, category, cityId, initialKind }: { onOpen: (id: string) => void; category: string; cityId: string; initialKind: "RENT" | "SALE" }) {
  const [kind, setKind] = useState<"RENT" | "SALE" | "BUSINESS">(initialKind);
  const [q, setQ] = useState("");
  const [properties, setProperties] = useState<Property[]>([]);
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [message, setMessage] = useState("");

  async function search() {
    setMessage("");
    try {
      if (kind === "BUSINESS") {
        const data = await api<{ items: Business[] }>(`/api/businesses?q=${encodeURIComponent(q)}`);
        setBusinesses(data.items);
      } else {
        const data = await api<{ items: Property[] }>(`/api/properties?listingType=${kind}&q=${encodeURIComponent(q)}&category=${encodeURIComponent(category)}&cityId=${encodeURIComponent(cityId)}`);
        setProperties(data.items);
      }
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : "खोज असफल");
    }
  }

  useEffect(() => { void search(); }, [kind]);

  return (
    <View style={styles.flex}>
      <View style={styles.pad}>
        <View style={styles.row}>
          {(["RENT", "SALE", "BUSINESS"] as const).map((item) => (
            <Pressable key={item} style={[styles.chip, kind === item && styles.chipOn]} onPress={() => setKind(item)}>
              <Text style={kind === item ? styles.chipTextOn : styles.chipText}>{item === "RENT" ? "भाडा" : item === "SALE" ? "किन्न" : "व्यवसाय"}</Text>
            </Pressable>
          ))}
        </View>
        <TextInput value={q} onChangeText={setQ} onSubmitEditing={() => void search()} placeholder="शब्द" style={styles.input} />
        {message ? <Text style={styles.error}>{message}</Text> : null}
      </View>
      {kind === "BUSINESS" ? (
        <FlatList data={businesses} keyExtractor={(item) => item.id} contentContainerStyle={styles.pad} ListEmptyComponent={<Text style={styles.muted}>यो खोजसँग मिल्ने परिणाम छैन।</Text>} renderItem={({ item }) => <Text style={styles.cardTitle}>{item.name}</Text>} />
      ) : (
        <FlatList data={properties} keyExtractor={(item) => item.id} contentContainerStyle={styles.pad} ListEmptyComponent={<Text style={styles.muted}>यो खोजसँग मिल्ने परिणाम छैन।</Text>} renderItem={({ item }) => <PropertyRow item={item} onOpen={onOpen} />} />
      )}
    </View>
  );
}

function Add({ user, settings, onNeedLogin }: { user: User | null; settings: Settings; onNeedLogin: () => void }) {
  const [mode, setMode] = useState<AddMode>("menu");
  if (!user && mode !== "video") {
    return (
      <View style={styles.pad}>
        <Text style={styles.h1}>सूची थप्नुहोस्</Text>
        <Text style={styles.muted}>सम्पत्ति वा व्यवसाय पठाउन पहिले प्रवेश गर्नुहोस्। भिडियो अनुरोध अतिथिले पनि गर्न सक्छ।</Text>
        <Pressable style={styles.button} onPress={onNeedLogin}><Text style={styles.buttonText}>प्रवेश</Text></Pressable>
        <Pressable style={styles.secondary} onPress={() => setMode("video")}><Text>भिडियो अनुरोध · {settings.currency} {settings.videoPrice}</Text></Pressable>
      </View>
    );
  }
  if (mode === "menu") {
    return (
      <View style={styles.pad}>
        <Text style={styles.h1}>के थप्ने?</Text>
        <Pressable style={styles.button} onPress={() => setMode("property")}><Text style={styles.buttonText}>सम्पत्ति सूची</Text></Pressable>
        <Pressable style={styles.button} onPress={() => setMode("business")}><Text style={styles.buttonText}>व्यवसाय दर्ता</Text></Pressable>
        <Pressable style={styles.button} onPress={() => setMode("promotion")}><Text style={styles.buttonText}>व्यवसाय प्रवर्द्धन</Text></Pressable>
        <Pressable style={styles.secondary} onPress={() => setMode("video")}><Text>भिडियो अनुरोध · {settings.currency} {settings.videoPrice}</Text></Pressable>
      </View>
    );
  }
  return (
    <ScrollView contentContainerStyle={styles.pad}>
      <Pressable onPress={() => setMode("menu")}><Text style={styles.link}>पछाडि</Text></Pressable>
      {mode === "property" && <PropertyForm />}
      {mode === "business" && <BusinessForm />}
      {mode === "promotion" && <PromotionForm />}
      {mode === "video" && <VideoForm settings={settings} />}
    </ScrollView>
  );
}

function PropertyForm() {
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
  const [pending, setPending] = useState(false);

  useEffect(() => {
    api<{ categories: Category[] }>("/api/categories").then((data) => {
      setCategories(data.categories);
      setCategoryId(data.categories[0]?.id || "");
    }).catch(() => undefined);
  }, []);

  async function submit() {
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
      setMessage(`पठाइयो। स्थिति: ${created.property.status}`);
    } catch (reason) {
      setMessage(reason instanceof ApiError ? reason.message : "पठाउन सकिएन");
    } finally {
      setPending(false);
    }
  }

  return (
    <View>
      <Text style={styles.h2}>नयाँ सम्पत्ति</Text>
      <Field value={title} onChange={setTitle} placeholder="शीर्षक" />
      <View style={styles.row}>{categories.map((item) => (
        <Pressable key={item.id} style={[styles.chip, categoryId === item.id && styles.chipOn]} onPress={() => setCategoryId(item.id)}>
          <Text style={categoryId === item.id ? styles.chipTextOn : styles.chipText}>{item.nameNe}</Text>
        </Pressable>
      ))}</View>
      <View style={styles.row}>
        <Pressable style={[styles.chip, listingType === "RENT" && styles.chipOn]} onPress={() => setListingType("RENT")}><Text>भाडा</Text></Pressable>
        <Pressable style={[styles.chip, listingType === "SALE" && styles.chipOn]} onPress={() => setListingType("SALE")}><Text>बिक्री</Text></Pressable>
      </View>
      <Field value={price} onChange={setPrice} placeholder="मूल्य" keyboard="numeric" />
      <Field value={description} onChange={setDescription} placeholder="विवरण, कम्तीमा २० अक्षर" />
      <Field value={ownerName} onChange={setOwnerName} placeholder="धनीको नाम" />
      <Field value={contactPhone} onChange={setContactPhone} placeholder="सम्पर्क नम्बर" keyboard="phone-pad" />
      <Pressable style={styles.secondary} onPress={async () => {
        const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.7 });
        if (!result.canceled) setPhoto(result.assets[0]?.uri || null);
      }}><Text>{photo ? "तस्बिर छानियो" : "तस्बिर छान्नुहोस्"}</Text></Pressable>
      {photo ? <Image source={{ uri: photo }} style={styles.preview} /> : null}
      {message ? <Text style={styles.muted}>{message}</Text> : null}
      <Pressable style={styles.button} disabled={pending} onPress={() => void submit()}><Text style={styles.buttonText}>{pending ? "पठाउँदै" : "समीक्षाका लागि पठाउनुहोस्"}</Text></Pressable>
    </View>
  );
}

function BusinessForm() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [description, setDescription] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  useEffect(() => {
    api<{ categories: Category[] }>("/api/categories?kind=business").then((data) => {
      setCategories(data.categories);
      setCategoryId(data.categories[0]?.id || "");
    }).catch(() => undefined);
  }, []);
  async function submit() {
    try {
      const data = await api<{ business: { status: string } }>("/api/businesses", { method: "POST", body: { name, categoryId, description, phone, intent: "submit" } });
      setMessage(`व्यवसाय पठाइयो। स्थिति: ${data.business.status}`);
    } catch (reason) {
      setMessage(reason instanceof ApiError ? reason.message : "पठाउन सकिएन");
    }
  }
  return (
    <View>
      <Text style={styles.h2}>व्यवसाय दर्ता</Text>
      <Field value={name} onChange={setName} placeholder="व्यवसायको नाम" />
      <View style={styles.row}>{categories.map((item) => (
        <Pressable key={item.id} style={[styles.chip, categoryId === item.id && styles.chipOn]} onPress={() => setCategoryId(item.id)}>
          <Text style={categoryId === item.id ? styles.chipTextOn : styles.chipText}>{item.nameNe}</Text>
        </Pressable>
      ))}</View>
      <Field value={description} onChange={setDescription} placeholder="विवरण" />
      <Field value={phone} onChange={setPhone} placeholder="फोन" keyboard="phone-pad" />
      {message ? <Text style={styles.muted}>{message}</Text> : null}
      <Pressable style={styles.button} onPress={() => void submit()}><Text style={styles.buttonText}>पठाउनुहोस्</Text></Pressable>
    </View>
  );
}

function PromotionForm() {
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [businessId, setBusinessId] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [message, setMessage] = useState("");
  useEffect(() => {
    api<{ items: Business[] }>("/api/businesses?mine=1").then((data) => {
      setBusinesses(data.items);
      setBusinessId(data.items[0]?.id || "");
    }).catch(() => undefined);
  }, []);
  async function submit() {
    try {
      const data = await api<{ post: { status: string } }>("/api/posts", { method: "POST", body: { businessId, type: "SPECIAL_OFFER", title, description, intent: "submit" } });
      setMessage(`प्रवर्द्धन पठाइयो। स्थिति: ${data.post.status}`);
    } catch (reason) {
      setMessage(reason instanceof ApiError ? reason.message : "पठाउन सकिएन");
    }
  }
  return (
    <View>
      <Text style={styles.h2}>प्रवर्द्धन</Text>
      {!businesses.length && <Text style={styles.muted}>पहिले व्यवसाय दर्ता गर्नुहोस्।</Text>}
      {businesses.map((item) => (
        <Pressable key={item.id} style={[styles.chip, businessId === item.id && styles.chipOn]} onPress={() => setBusinessId(item.id)}>
          <Text>{item.name} · {item.status}</Text>
        </Pressable>
      ))}
      <Field value={title} onChange={setTitle} placeholder="शीर्षक" />
      <Field value={description} onChange={setDescription} placeholder="विवरण" />
      {message ? <Text style={styles.muted}>{message}</Text> : null}
      <Pressable style={styles.button} disabled={!businessId} onPress={() => void submit()}><Text style={styles.buttonText}>पठाउनुहोस्</Text></Pressable>
    </View>
  );
}

function VideoForm({ settings }: { settings: Settings }) {
  const [businessName, setBusinessName] = useState("");
  const [contactName, setContactName] = useState("");
  const [phone, setPhone] = useState("");
  const [category, setCategory] = useState("");
  const [location, setLocation] = useState("");
  const [offering, setOffering] = useState("");
  const [message, setMessage] = useState("");
  async function submit() {
    const form = new FormData();
    form.append("businessName", businessName);
    form.append("contactName", contactName);
    form.append("phone", phone);
    form.append("category", category);
    form.append("location", location);
    form.append("offering", offering);
    try {
      const data = await api<{ request: { requestCode: string } }>("/api/content-requests", { method: "POST", form });
      setMessage(`अनुरोध ${data.request.requestCode} दर्ता भयो। टोलीले फोन गर्नेछ।`);
    } catch (reason) {
      setMessage(reason instanceof ApiError ? reason.message : "पठाउन सकिएन");
    }
  }
  return (
    <View>
      <Text style={styles.h2}>भिडियो अनुरोध</Text>
      <Text style={styles.muted}>सुरु मूल्य {settings.currency} {settings.videoPrice}। भुक्तानी अहिले अनलाइन होइन।</Text>
      <Field value={businessName} onChange={setBusinessName} placeholder="व्यवसायको नाम" />
      <Field value={contactName} onChange={setContactName} placeholder="सम्पर्क व्यक्तिको नाम" />
      <Field value={phone} onChange={setPhone} placeholder="फोन" keyboard="phone-pad" />
      <Field value={category} onChange={setCategory} placeholder="श्रेणी" />
      <Field value={location} onChange={setLocation} placeholder="स्थान" />
      <Field value={offering} onChange={setOffering} placeholder="व्यवसायले के दिन्छ?" />
      {message ? <Text style={styles.muted}>{message}</Text> : null}
      <Pressable style={styles.button} onPress={() => void submit()}><Text style={styles.buttonText}>अनुरोध पठाउनुहोस्</Text></Pressable>
    </View>
  );
}

function Saved({ user, onNeedLogin, onOpen }: { user: User | null; onNeedLogin: () => void; onOpen: (id: string) => void }) {
  const [items, setItems] = useState<Property[]>([]);
  useEffect(() => {
    if (!user) return;
    api<{ items: Property[] }>("/api/favorites").then((data) => setItems(data.items)).catch(() => undefined);
  }, [user]);
  if (!user) return <View style={styles.pad}><Text style={styles.muted}>सुरक्षित सूची हेर्न प्रवेश गर्नुहोस्।</Text><Pressable style={styles.button} onPress={onNeedLogin}><Text style={styles.buttonText}>प्रवेश</Text></Pressable></View>;
  return (
    <FlatList data={items} keyExtractor={(item) => item.id} contentContainerStyle={styles.pad} ListEmptyComponent={<Text style={styles.muted}>सुरक्षित सम्पत्ति छैन।</Text>} renderItem={({ item }) => <PropertyRow item={item} onOpen={onOpen} />} />
  );
}

function Profile({ user, settings, locale, onChange, onRoute }: { user: User | null; settings: Settings; locale: Locale; onChange: () => Promise<void>; onRoute: (route: Route) => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [mode, setMode] = useState<"login" | "register">("login");
  const [server, setServer] = useState(defaultApiBase());
  const [mine, setMine] = useState<Property[]>([]);
  const [message, setMessage] = useState("");

  useEffect(() => { apiBase().then(setServer).catch(() => undefined); }, []);
  useEffect(() => {
    if (!user) return;
    api<{ items: Property[] }>("/api/properties?mine=1").then((data) => setMine(data.items)).catch(() => undefined);
  }, [user]);

  async function submit() {
    setMessage("");
    try {
      const path = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const body = mode === "login" ? { email, password } : { name, email, phone, password, confirmPassword: password };
      const data = await api<{ token: string }>(path, { method: "POST", body });
      await setToken(data.token);
      await onChange();
    } catch (reason) {
      setMessage(reason instanceof ApiError ? reason.message : "प्रवेश असफल");
    }
  }

  if (!user) {
    return (
      <ScrollView contentContainerStyle={styles.pad}>
        <Text style={styles.h1}>{mode === "login" ? "प्रवेश" : "दर्ता"}</Text>
        {mode === "register" && <Field value={name} onChange={setName} placeholder="पूरा नाम" />}
        <Field value={email} onChange={setEmail} placeholder="इमेल" keyboard="email-address" />
        {mode === "register" && <Field value={phone} onChange={setPhone} placeholder="फोन" keyboard="phone-pad" />}
        <Field value={password} onChange={setPassword} placeholder="पासवर्ड" secure />
        {message ? <Text style={styles.error}>{message}</Text> : null}
        <Pressable style={styles.button} onPress={() => void submit()}><Text style={styles.buttonText}>{mode === "login" ? "प्रवेश गर्नुहोस्" : "खाता खोल्नुहोस्"}</Text></Pressable>
        <Pressable onPress={() => setMode(mode === "login" ? "register" : "login")}><Text style={styles.link}>{mode === "login" ? "नयाँ खाता" : "पहिले नै दर्ता छ"}</Text></Pressable>
        <Pressable onPress={() => onRoute({ name: "forgot" })}><Text style={styles.link}>{locale === "en" ? "Forgot password?" : "पासवर्ड बिर्सनुभयो?"}</Text></Pressable>
        <Text style={styles.h2}>सर्भर</Text>
        <Field value={server} onChange={setServer} placeholder="http://10.0.2.2:3000" />
        <Pressable style={styles.secondary} onPress={() => void setApiBase(server)}><Text>सर्भर सुरक्षित गर्नुहोस्</Text></Pressable>
      </ScrollView>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.pad}>
      <Text style={styles.h1}>{user.name}</Text>
      <Text style={styles.muted}>{user.email} · {user.role} · {settings.platformName}</Text>
      <View style={styles.row}>
        <Pressable style={styles.chip} onPress={() => onRoute({ name: "inquiries" })}><Text style={styles.chipText}>{locale === "en" ? "Inquiries" : "सोधपुछ"}</Text></Pressable>
        <Pressable style={styles.chip} onPress={() => onRoute({ name: "notices" })}><Text style={styles.chipText}>{locale === "en" ? "Notifications" : "सूचना"}</Text></Pressable>
        <Pressable style={styles.chip} onPress={() => onRoute({ name: "requests" })}><Text style={styles.chipText}>{locale === "en" ? "Video requests" : "भिडियो"}</Text></Pressable>
        <Pressable style={styles.chip} onPress={() => onRoute({ name: "account" })}><Text style={styles.chipText}>{locale === "en" ? "Account" : "खाता"}</Text></Pressable>
      </View>
      <Text style={styles.h2}>मेरा सम्पत्ति</Text>
      {mine.length ? mine.map((item) => (
        <View key={item.id} style={styles.card}>
          <Text style={styles.cardTitle}>{item.title}</Text>
          <Text style={styles.muted}>{item.status}{item.rejectionReason ? ` · ${item.rejectionReason}` : ""}</Text>
        </View>
      )) : <Text style={styles.muted}>अहिले सूची छैन।</Text>}
      <Pressable style={styles.secondary} onPress={async () => { await setToken(null); await onChange(); }}><Text>बाहिर निस्कनुहोस्</Text></Pressable>
    </ScrollView>
  );
}

function PropertyRow({ item, onOpen }: { item: Property; onOpen: (id: string) => void }) {
  const place = [item.areaName, item.city?.nameNe].filter(Boolean).join(", ");
  return (
    <Pressable style={styles.card} onPress={() => onOpen(item.slug || item.id)}>
      <Text style={styles.cardTitle}>{item.title}</Text>
      <Text style={styles.muted}>{item.currency} {item.price}{item.listingType === "RENT" ? " / महिना" : ""}{place ? ` · ${place}` : ""}</Text>
      {item.isSponsored ? <Text style={styles.sponsored}>प्रायोजित</Text> : null}
    </Pressable>
  );
}

function Field({ value, onChange, placeholder, keyboard, secure }: { value: string; onChange: (value: string) => void; placeholder: string; keyboard?: "default" | "numeric" | "email-address" | "phone-pad"; secure?: boolean }) {
  return <TextInput value={value} onChangeText={onChange} placeholder={placeholder} keyboardType={keyboard || "default"} secureTextEntry={secure} autoCapitalize="none" style={styles.input} />;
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
  screen: { flex: 1, backgroundColor: "#f3efe7" },
  splash: { flex: 1, backgroundColor: "#f3efe7", alignItems: "center", justifyContent: "center", gap: 12 },
  body: { flex: 1 },
  flex: { flex: 1 },
  pad: { padding: 16, gap: 10 },
  kicker: { color: "#0f5c56", letterSpacing: 1, fontSize: 12 },
  h1: { fontSize: 28, fontWeight: "700", color: "#1c1915" },
  h2: { marginTop: 12, fontSize: 18, fontWeight: "700", color: "#1c1915" },
  muted: { color: "#5c564e", lineHeight: 20 },
  error: { color: "#9f2d2d" },
  link: { color: "#0f5c56", marginVertical: 8 },
  card: { backgroundColor: "#fffdf8", borderRadius: 18, padding: 14, borderWidth: 1, borderColor: "#e4ddd0", marginBottom: 8 },
  cardTitle: { fontSize: 16, fontWeight: "600", color: "#1c1915" },
  sponsored: { marginTop: 6, alignSelf: "flex-start", backgroundColor: "#0f5c56", color: "#f6f1ea", borderRadius: 99, overflow: "hidden", paddingHorizontal: 8, paddingVertical: 2, fontSize: 12 },
  input: { backgroundColor: "#fffdf8", borderWidth: 1, borderColor: "#e4ddd0", borderRadius: 14, paddingHorizontal: 12, paddingVertical: 10, color: "#1c1915" },
  button: { backgroundColor: "#0f5c56", borderRadius: 999, paddingVertical: 12, alignItems: "center", marginTop: 8 },
  buttonText: { color: "#f6f1ea", fontWeight: "600" },
  secondary: { borderWidth: 1, borderColor: "#e4ddd0", borderRadius: 999, paddingVertical: 12, alignItems: "center", marginTop: 8, backgroundColor: "#fffdf8" },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: "#fffdf8", borderWidth: 1, borderColor: "#e4ddd0" },
  chipOn: { backgroundColor: "#0f5c56", borderColor: "#0f5c56" },
  chipText: { color: "#1c1915" },
  chipTextOn: { color: "#f6f1ea" },
  preview: { width: "100%", height: 160, borderRadius: 16, marginTop: 8 },
  dock: { flexDirection: "row", borderTopWidth: 1, borderTopColor: "#e4ddd0", backgroundColor: "#fffdf8", paddingVertical: 8, paddingHorizontal: 6 },
  dockItem: { flex: 1, alignItems: "center", paddingVertical: 8, borderRadius: 12 },
  dockOn: { backgroundColor: "#efe8db" },
  dockText: { fontSize: 12, color: "#5c564e" },
  dockTextOn: { color: "#1c1915", fontWeight: "700" },
});
