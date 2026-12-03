import { useEffect, useState } from "react";
import { ActivityIndicator, FlatList, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import * as SecureStore from "expo-secure-store";
import { ApiError, api, apiBase } from "./api";

export type Locale = "ne" | "en";

const text = {
  ne: {
    back: "पछाडि",
    loading: "लोड हुँदैछ",
    empty: "अहिले केही छैन।",
    missing: "यो पृष्ठ भेटिएन।",
    offline: "सर्भर जोडिएन। इन्टरनेट वा एपको सर्भर ठेगाना जाँच्नुहोस्।",
    rent: "भाडा",
    sale: "बिक्री",
    month: "/ महिना",
    photos: "तस्बिर",
    noPhoto: "तस्बिर छैन।",
    save: "मनपर्ने",
    saved: "मनपर्नेमा छ",
    ask: "सोधपुछ पठाउनुहोस्",
    sent: "सोधपुछ पठाइयो।",
    login: "पहिले प्रवेश गर्नुहोस्।",
    inquiries: "मेरा सोधपुछ",
    notices: "सूचना",
    requests: "भिडियो अनुरोध",
    account: "खाता सेटिङ",
    forgot: "पासवर्ड बिर्सनुभयो?",
    reset: "पासवर्ड बदल्नुहोस्",
    categories: "श्रेणी",
    cities: "शहर",
    reply: "जवाफ",
    markRead: "पढियो भन्ने चिन्ह",
    name: "नाम",
    phone: "फोन",
    email: "इमेल",
    message: "सन्देश",
    token: "रिसेट कोड",
    password: "नयाँ पासवर्ड",
    confirm: "फेरि पासवर्ड",
    current: "हालको पासवर्ड",
    submit: "पठाउनुहोस्",
    savedOk: "सुरक्षित भयो।",
    introTitle: "KhojSewa",
    intro: ["सम्पत्ति खोज्नुहोस्", "मनपर्ने सुरक्षित राख्नुहोस्", "सोधपुछ यहीँबाट पठाउनुहोस्"],
    introEn: ["Search properties", "Save favourites", "Send an inquiry"],
    next: "अर्को",
    start: "सुरु गर्नुहोस्",
    skip: "छोड्नुहोस्",
  },
  en: {
    back: "Back",
    loading: "Loading",
    empty: "Nothing here yet.",
    missing: "This page was not found.",
    offline: "The server did not connect. Check the internet or the app server address.",
    rent: "Rent",
    sale: "Buy",
    month: "/ month",
    photos: "Photos",
    noPhoto: "No photo yet.",
    save: "Save",
    saved: "Saved",
    ask: "Send inquiry",
    sent: "Inquiry sent.",
    login: "Sign in first.",
    inquiries: "My inquiries",
    notices: "Notifications",
    requests: "Video requests",
    account: "Account settings",
    forgot: "Forgot password?",
    reset: "Reset password",
    categories: "Categories",
    cities: "Cities",
    reply: "Reply",
    markRead: "Mark as read",
    name: "Name",
    phone: "Phone",
    email: "Email",
    message: "Message",
    token: "Reset code",
    password: "New password",
    confirm: "Confirm password",
    current: "Current password",
    submit: "Send",
    savedOk: "Saved.",
    introTitle: "KhojSewa",
    intro: ["Search properties", "Save favourites", "Send an inquiry"],
    introEn: ["सम्पत्ति खोज्नुहोस्", "मनपर्ने सुरक्षित राख्नुहोस्", "सोधपुछ पठाउनुहोस्"],
    next: "Next",
    start: "Start",
    skip: "Skip",
  },
} as const;

export function label(locale: Locale) {
  return text[locale];
}

export function money(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat("ne-NP", { style: "currency", currency: currency || "NPR", maximumFractionDigits: 0 }).format(amount);
  } catch {
    return `${currency || "NPR"} ${amount}`;
  }
}

export function when(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("ne-NP", { timeZone: "Asia/Kathmandu", dateStyle: "medium", timeStyle: "short" }).format(date);
}

function problem(reason: unknown, locale: Locale) {
  if (reason instanceof ApiError) return reason.message;
  if (reason instanceof Error && /network|failed to fetch|network request failed/i.test(reason.message)) return text[locale].offline;
  return text[locale].offline;
}

async function picture(url: string | null | undefined, base: string) {
  if (!url) return "";
  if (url.startsWith("http")) return url;
  return `${base}${url}`;
}

export function Onboarding({ locale, onDone }: { locale: Locale; onDone: () => void }) {
  const copy = text[locale];
  const [step, setStep] = useState(0);
  async function finish() {
    await SecureStore.setItemAsync("ks_onboarded", "1");
    onDone();
  }
  return (
    <View style={styles.pad}>
      <Text style={styles.kicker}>{copy.introTitle}</Text>
      <Text style={styles.h1}>{copy.intro[step]}</Text>
      <Text style={styles.muted}>{copy.introEn[step]}</Text>
      <Pressable style={styles.button} onPress={() => (step === 2 ? void finish() : setStep(step + 1))}>
        <Text style={styles.buttonText}>{step === 2 ? copy.start : copy.next}</Text>
      </Pressable>
      <Pressable onPress={() => void finish()}><Text style={styles.link}>{copy.skip}</Text></Pressable>
    </View>
  );
}

type Detail = {
  id: string;
  title: string;
  description?: string;
  price: number;
  currency: string;
  listingType: string;
  areaName?: string | null;
  city?: { nameNe?: string; name?: string } | null;
  coverUrl?: string | null;
  images?: { id: string; url: string; isVideo: boolean }[];
  bedrooms?: number | null;
  bathrooms?: number | null;
  canContact?: boolean;
  contactPhone?: string | null;
  ownerPublic?: { name: string };
};

export function PropertyDetail({ id, locale, signedIn, onBack, onNeedLogin }: { id: string; locale: Locale; signedIn: boolean; onBack: () => void; onNeedLogin: () => void }) {
  const copy = text[locale];
  const [item, setItem] = useState<Detail | null>(null);
  const [base, setBase] = useState("");
  const [photo, setPhoto] = useState("");
  const [message, setMessage] = useState("");
  const [note, setNote] = useState("");
  const [saved, setSaved] = useState(false);
  const [pending, setPending] = useState(true);

  useEffect(() => {
    let live = true;
    Promise.all([apiBase(), api<{ property: Detail | null }>(`/api/properties/${encodeURIComponent(id)}`)])
      .then(async ([origin, data]) => {
        if (!live) return;
        setBase(origin);
        setItem(data.property);
        const first = data.property?.images?.find((image) => !image.isVideo)?.url || data.property?.coverUrl;
        setPhoto(await picture(first, origin));
        setPending(false);
      })
      .catch((reason) => {
        if (!live) return;
        setNote(problem(reason, locale));
        setPending(false);
      });
    return () => { live = false; };
  }, [id, locale]);

  if (pending) return <View style={styles.pad}><ActivityIndicator color="#0f5c56" /><Text style={styles.muted}>{copy.loading}</Text></View>;
  if (!item) return <View style={styles.pad}><Pressable onPress={onBack}><Text style={styles.link}>{copy.back}</Text></Pressable><Text style={styles.muted}>{note || copy.missing}</Text></View>;
  const photos = (item.images || []).filter((image) => !image.isVideo);
  const place = [item.areaName, item.city?.nameNe || item.city?.name].filter(Boolean).join(", ");
  return (
    <ScrollView contentContainerStyle={styles.pad}>
      <Pressable onPress={onBack}><Text style={styles.link}>{copy.back}</Text></Pressable>
      {photo ? <Image source={{ uri: photo }} style={styles.hero} /> : <Text style={styles.muted}>{copy.noPhoto}</Text>}
      <Text style={styles.h1}>{item.title}</Text>
      <Text style={styles.price}>{money(item.price, item.currency)}{item.listingType === "RENT" ? ` ${copy.month}` : ""}</Text>
      {place ? <Text style={styles.muted}>{place}</Text> : null}
      <Text style={styles.muted}>{item.listingType === "RENT" ? copy.rent : copy.sale}{item.bedrooms ? ` · ${item.bedrooms}` : ""}{item.bathrooms ? ` · ${item.bathrooms}` : ""}</Text>
      {item.ownerPublic?.name ? <Text style={styles.muted}>{item.ownerPublic.name}</Text> : null}
      {item.description ? <Text style={styles.body}>{item.description}</Text> : null}
      <Text style={styles.h2}>{copy.photos}</Text>
      <FlatList
        horizontal
        data={photos}
        keyExtractor={(image) => image.id}
        ListEmptyComponent={<Text style={styles.muted}>{copy.noPhoto}</Text>}
        renderItem={({ item: image }) => (
          <Pressable onPress={() => setPhoto(image.url.startsWith("http") ? image.url : `${base}${image.url}`)}>
            <Image source={{ uri: image.url.startsWith("http") ? image.url : `${base}${image.url}` }} style={styles.thumb} />
          </Pressable>
        )}
      />
      <Pressable style={styles.secondary} onPress={() => {
        if (!signedIn) { onNeedLogin(); return; }
        void api<{ saved: boolean }>("/api/favorites", { method: "POST", body: { propertyId: item.id } })
          .then((data) => setSaved(data.saved))
          .catch((reason) => setNote(problem(reason, locale)));
      }}><Text>{saved ? copy.saved : copy.save}</Text></Pressable>
      {item.canContact ? (
        <View>
          <Text style={styles.h2}>{copy.ask}</Text>
          <TextInput value={message} onChangeText={setMessage} placeholder={copy.message} style={styles.input} />
          <Pressable style={styles.button} onPress={() => {
            void api("/api/inquiries", { method: "POST", body: { propertyId: item.id, message, preferredContact: "MESSAGES" } })
              .then(() => { setMessage(""); setNote(copy.sent); })
              .catch((reason) => setNote(problem(reason, locale)));
          }}><Text style={styles.buttonText}>{copy.submit}</Text></Pressable>
        </View>
      ) : null}
      {note ? <Text style={styles.muted}>{note}</Text> : null}
    </ScrollView>
  );
}

type Category = { id: string; nameNe: string; nameEn: string; slug: string; defaultType: "RENT" | "SALE" | null };
type City = { id: string; name: string; nameNe: string };

export function CategoryList({ locale, onBack, onPick }: { locale: Locale; onBack: () => void; onPick: (category: Category) => void }) {
  const copy = text[locale];
  const [items, setItems] = useState<Category[]>([]);
  const [note, setNote] = useState("");
  useEffect(() => {
    api<{ categories: Category[] }>("/api/categories").then((data) => setItems(data.categories)).catch((reason) => setNote(problem(reason, locale)));
  }, [locale]);
  return (
    <ScrollView contentContainerStyle={styles.pad}>
      <Pressable onPress={onBack}><Text style={styles.link}>{copy.back}</Text></Pressable>
      <Text style={styles.h1}>{copy.categories}</Text>
      {note ? <Text style={styles.error}>{note}</Text> : null}
      {items.length ? items.map((item) => (
        <Pressable key={item.id} style={styles.card} onPress={() => onPick(item)}>
          <Text style={styles.cardTitle}>{locale === "en" ? item.nameEn : item.nameNe}</Text>
        </Pressable>
      )) : <Text style={styles.muted}>{copy.empty}</Text>}
    </ScrollView>
  );
}

export function CityList({ locale, onBack, onPick }: { locale: Locale; onBack: () => void; onPick: (city: City) => void }) {
  const copy = text[locale];
  const [items, setItems] = useState<City[]>([]);
  const [note, setNote] = useState("");
  useEffect(() => {
    api<{ cities: City[] }>("/api/locations?cities=1").then((data) => setItems(data.cities)).catch((reason) => setNote(problem(reason, locale)));
  }, [locale]);
  return (
    <ScrollView contentContainerStyle={styles.pad}>
      <Pressable onPress={onBack}><Text style={styles.link}>{copy.back}</Text></Pressable>
      <Text style={styles.h1}>{copy.cities}</Text>
      {note ? <Text style={styles.error}>{note}</Text> : null}
      {items.map((item) => (
        <Pressable key={item.id} style={styles.card} onPress={() => onPick(item)}>
          <Text style={styles.cardTitle}>{locale === "en" ? item.name : item.nameNe || item.name}</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

type InquiryCard = { id: string; reference: string; status: string; preview?: string; property: { title: string } };
type InquiryThread = InquiryCard & { messages: { id: string; body: string; createdAt: string; mine: boolean }[] };

export function InquiryList({ locale, onBack, onOpen }: { locale: Locale; onBack: () => void; onOpen: (id: string) => void }) {
  const copy = text[locale];
  const [items, setItems] = useState<InquiryCard[]>([]);
  const [note, setNote] = useState("");
  useEffect(() => {
    api<{ items: InquiryCard[] }>("/api/inquiries?box=sent").then((data) => setItems(data.items)).catch((reason) => setNote(problem(reason, locale)));
  }, [locale]);
  return (
    <ScrollView contentContainerStyle={styles.pad}>
      <Pressable onPress={onBack}><Text style={styles.link}>{copy.back}</Text></Pressable>
      <Text style={styles.h1}>{copy.inquiries}</Text>
      {note ? <Text style={styles.error}>{note}</Text> : null}
      {items.length ? items.map((item) => (
        <Pressable key={item.id} style={styles.card} onPress={() => onOpen(item.id)}>
          <Text style={styles.cardTitle}>{item.property.title}</Text>
          <Text style={styles.muted}>{item.reference} · {item.status}</Text>
          {item.preview ? <Text style={styles.muted}>{item.preview}</Text> : null}
        </Pressable>
      )) : <Text style={styles.muted}>{copy.empty}</Text>}
    </ScrollView>
  );
}

export function InquiryThreadView({ id, locale, onBack }: { id: string; locale: Locale; onBack: () => void }) {
  const copy = text[locale];
  const [item, setItem] = useState<InquiryThread | null>(null);
  const [message, setMessage] = useState("");
  const [note, setNote] = useState("");
  function load() {
    api<InquiryThread>(`/api/inquiries/${id}`).then(setItem).catch((reason) => setNote(problem(reason, locale)));
  }
  useEffect(load, [id]);
  return (
    <ScrollView contentContainerStyle={styles.pad}>
      <Pressable onPress={onBack}><Text style={styles.link}>{copy.back}</Text></Pressable>
      <Text style={styles.h1}>{item?.property.title || copy.inquiries}</Text>
      {item?.messages.map((row) => <Text key={row.id} style={styles.cardTitle}>{row.mine ? "• " : ""}{row.body}</Text>)}
      <TextInput value={message} onChangeText={setMessage} placeholder={copy.reply} style={styles.input} />
      <Pressable style={styles.button} onPress={() => {
        void api(`/api/inquiries/${id}/messages`, { method: "POST", body: { message } })
          .then(() => { setMessage(""); load(); })
          .catch((reason) => setNote(problem(reason, locale)));
      }}><Text style={styles.buttonText}>{copy.submit}</Text></Pressable>
      {note ? <Text style={styles.muted}>{note}</Text> : null}
    </ScrollView>
  );
}

type Notice = { id: string; title: string; body: string; createdAt: string; readAt: string | null };

export function NoticeList({ locale, onBack }: { locale: Locale; onBack: () => void }) {
  const copy = text[locale];
  const [items, setItems] = useState<Notice[]>([]);
  const [note, setNote] = useState("");
  function load() {
    api<{ items: Notice[] }>("/api/notifications").then((data) => setItems(data.items)).catch((reason) => setNote(problem(reason, locale)));
  }
  useEffect(load, [locale]);
  return (
    <ScrollView contentContainerStyle={styles.pad}>
      <Pressable onPress={onBack}><Text style={styles.link}>{copy.back}</Text></Pressable>
      <Text style={styles.h1}>{copy.notices}</Text>
      <Pressable style={styles.secondary} onPress={() => { void api("/api/notifications", { method: "POST", body: {} }).then(load).catch((reason) => setNote(problem(reason, locale))); }}><Text>{copy.markRead}</Text></Pressable>
      {note ? <Text style={styles.error}>{note}</Text> : null}
      {items.length ? items.map((item) => (
        <View key={item.id} style={styles.card}>
          <Text style={styles.cardTitle}>{item.title}</Text>
          <Text style={styles.muted}>{item.body}</Text>
          <Text style={styles.muted}>{when(item.createdAt)}{item.readAt ? "" : " · •"}</Text>
        </View>
      )) : <Text style={styles.muted}>{copy.empty}</Text>}
    </ScrollView>
  );
}

type VideoRequest = { id: string; requestCode: string; businessName: string; status: string };

export function RequestList({ locale, onBack }: { locale: Locale; onBack: () => void }) {
  const copy = text[locale];
  const [items, setItems] = useState<VideoRequest[]>([]);
  const [note, setNote] = useState("");
  useEffect(() => {
    api<{ items: VideoRequest[] }>("/api/content-requests?mine=1").then((data) => setItems(data.items)).catch((reason) => setNote(problem(reason, locale)));
  }, [locale]);
  return (
    <ScrollView contentContainerStyle={styles.pad}>
      <Pressable onPress={onBack}><Text style={styles.link}>{copy.back}</Text></Pressable>
      <Text style={styles.h1}>{copy.requests}</Text>
      {note ? <Text style={styles.error}>{note}</Text> : null}
      {items.length ? items.map((item) => (
        <View key={item.id} style={styles.card}>
          <Text style={styles.cardTitle}>{item.businessName}</Text>
          <Text style={styles.muted}>{item.requestCode} · {item.status}</Text>
        </View>
      )) : <Text style={styles.muted}>{copy.empty}</Text>}
    </ScrollView>
  );
}

export function AccountScreen({ locale, onBack, onLocale }: { locale: Locale; onBack: () => void; onLocale: (locale: Locale) => void }) {
  const copy = text[locale];
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [address, setAddress] = useState("");
  const [bio, setBio] = useState("");
  const [contactPreference, setContactPreference] = useState("");
  const [marketingEmail, setMarketingEmail] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [note, setNote] = useState("");
  useEffect(() => {
    api<{ account: { name: string; phone: string; whatsapp: string; address: string; bio: string; contactPreference: string; marketingEmail: boolean } }>("/api/account").then((data) => {
      setName(data.account.name);
      setPhone(data.account.phone);
      setWhatsapp(data.account.whatsapp || "");
      setAddress(data.account.address || "");
      setBio(data.account.bio || "");
      setContactPreference(data.account.contactPreference || "");
      setMarketingEmail(data.account.marketingEmail === true);
    }).catch((reason) => setNote(problem(reason, locale)));
  }, [locale]);
  return (
    <ScrollView contentContainerStyle={styles.pad}>
      <Pressable onPress={onBack}><Text style={styles.link}>{copy.back}</Text></Pressable>
      <Text style={styles.h1}>{copy.account}</Text>
      <View style={styles.row}>
        <Pressable style={[styles.chip, locale === "ne" && styles.chipOn]} onPress={() => onLocale("ne")}><Text style={locale === "ne" ? styles.chipTextOn : styles.chipText}>नेपाली</Text></Pressable>
        <Pressable style={[styles.chip, locale === "en" && styles.chipOn]} onPress={() => onLocale("en")}><Text style={locale === "en" ? styles.chipTextOn : styles.chipText}>English</Text></Pressable>
      </View>
      <TextInput value={name} onChangeText={setName} placeholder={copy.name} style={styles.input} />
      <TextInput value={phone} onChangeText={setPhone} placeholder={copy.phone} style={styles.input} />
      <Pressable style={styles.button} onPress={() => {
        void api("/api/account", { method: "PATCH", body: { name, phone, locale, whatsapp, address, bio, contactPreference, marketingEmail } })
          .then(() => setNote(copy.savedOk))
          .catch((reason) => setNote(problem(reason, locale)));
      }}><Text style={styles.buttonText}>{copy.submit}</Text></Pressable>
      <Text style={styles.h2}>{copy.password}</Text>
      <TextInput value={currentPassword} onChangeText={setCurrentPassword} placeholder={copy.current} secureTextEntry style={styles.input} />
      <TextInput value={newPassword} onChangeText={setNewPassword} placeholder={copy.password} secureTextEntry style={styles.input} />
      <Pressable style={styles.secondary} onPress={() => {
        void api<{ token: string }>("/api/account", { method: "POST", body: { currentPassword, newPassword } }).then(async (data) => {
          const { setToken } = await import("./api");
          if (data.token) await setToken(data.token);
          setCurrentPassword("");
          setNewPassword("");
          setNote(copy.savedOk);
        }).catch((reason) => setNote(problem(reason, locale)));
      }}><Text>{copy.submit}</Text></Pressable>
      {note ? <Text style={styles.muted}>{note}</Text> : null}
    </ScrollView>
  );
}

export function ForgotScreen({ locale, onBack }: { locale: Locale; onBack: () => void }) {
  const copy = text[locale];
  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [note, setNote] = useState("");
  return (
    <ScrollView contentContainerStyle={styles.pad}>
      <Pressable onPress={onBack}><Text style={styles.link}>{copy.back}</Text></Pressable>
      <Text style={styles.h1}>{copy.forgot}</Text>
      <TextInput value={email} onChangeText={setEmail} autoCapitalize="none" placeholder={copy.email} style={styles.input} />
      <Pressable style={styles.button} onPress={() => {
        void api<{ ok: boolean; devLink?: string }>("/api/auth/forgot", { method: "POST", body: { email } })
          .then((data) => setNote(data.devLink || copy.savedOk))
          .catch((reason) => setNote(problem(reason, locale)));
      }}><Text style={styles.buttonText}>{copy.submit}</Text></Pressable>
      <Text style={styles.h2}>{copy.reset}</Text>
      <TextInput value={token} onChangeText={setToken} autoCapitalize="none" placeholder={copy.token} style={styles.input} />
      <TextInput value={password} onChangeText={setPassword} secureTextEntry placeholder={copy.password} style={styles.input} />
      <TextInput value={confirmPassword} onChangeText={setConfirmPassword} secureTextEntry placeholder={copy.confirm} style={styles.input} />
      <Pressable style={styles.secondary} onPress={() => {
        void api("/api/auth/reset", { method: "POST", body: { token, password, confirmPassword } })
          .then(() => setNote(copy.savedOk))
          .catch((reason) => setNote(problem(reason, locale)));
      }}><Text>{copy.submit}</Text></Pressable>
      {note ? <Text style={styles.muted}>{note}</Text> : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  pad: { padding: 16, gap: 10 },
  kicker: { color: "#0f5c56", letterSpacing: 1, fontSize: 12 },
  h1: { fontSize: 28, fontWeight: "700", color: "#1c1915" },
  h2: { marginTop: 12, fontSize: 18, fontWeight: "700", color: "#1c1915" },
  body: { color: "#1c1915", lineHeight: 22 },
  muted: { color: "#5c564e", lineHeight: 20 },
  error: { color: "#9f2d2d" },
  link: { color: "#0f5c56", marginVertical: 8 },
  price: { color: "#0f5c56", fontSize: 22, fontWeight: "700" },
  card: { backgroundColor: "#fffdf8", borderRadius: 18, padding: 14, borderWidth: 1, borderColor: "#e4ddd0" },
  cardTitle: { fontSize: 16, fontWeight: "600", color: "#1c1915" },
  input: { backgroundColor: "#fffdf8", borderWidth: 1, borderColor: "#e4ddd0", borderRadius: 14, paddingHorizontal: 12, paddingVertical: 10, color: "#1c1915" },
  button: { backgroundColor: "#0f5c56", borderRadius: 999, paddingVertical: 12, alignItems: "center", marginTop: 8 },
  buttonText: { color: "#f6f1ea", fontWeight: "600" },
  secondary: { borderWidth: 1, borderColor: "#e4ddd0", borderRadius: 999, paddingVertical: 12, alignItems: "center", marginTop: 8, backgroundColor: "#fffdf8" },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: "#fffdf8", borderWidth: 1, borderColor: "#e4ddd0" },
  chipOn: { backgroundColor: "#0f5c56", borderColor: "#0f5c56" },
  chipText: { color: "#1c1915" },
  chipTextOn: { color: "#f6f1ea" },
  hero: { width: "100%", height: 220, borderRadius: 18, backgroundColor: "#e4ddd0" },
  thumb: { width: 92, height: 72, borderRadius: 12, marginRight: 8, backgroundColor: "#e4ddd0" },
});
