import { useEffect, useState } from "react";
import { ActivityIndicator, FlatList, Image, Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import * as SecureStore from "expo-secure-store";
import { ApiError, api, apiBase } from "./api";
import { changePasswordProblem, pairProblem } from "./checks";
import { statusLabel } from "./labels";
import { mediaUrl, resetToken } from "./query";
import { theme } from "./theme";
import { BrandMark, Field } from "./ui";

export type Locale = "ne" | "en";

const text = {
  ne: {
    back: "पछाडि",
    loading: "लोड हुँदैछ",
    empty: "अहिले केही छैन।",
    missing: "यो पृष्ठ भेटिएन।",
    unavailable: "यो सम्पत्ति उपलब्ध छैन वा म्याद सकिएको छ।",
    openSite: "वेबसाइटमा खोल्नुहोस्",
    resetStarted: "यदि खाता छ भने रिसेट सुरु भयो। इमेल पुगेको पुष्टि हुँदैन।",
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
    businessMissing: "यो व्यवसाय उपलब्ध छैन।",
    offerMissing: "यो अफर उपलब्ध छैन।",
    whatsapp: "व्हाट्सएप",
    address: "ठेगाना",
    bio: "परिचय",
    marketingOn: "इमेल सूचना खुला छ",
    marketingOff: "इमेल सूचना बन्द छ",
    contactPref: "सम्पर्क रोजाइ",
    unread: "नपढिएको",
    read: "पढियो",
    weakPassword: "पासवर्ड कम्तीमा ८ अक्षरको हुनुपर्छ र अक्षर तथा अंक दुवै चाहिन्छ।",
    mismatch: "दुवै पासवर्ड मिल्नुपर्छ।",
    needMessage: "सन्देश छोटो छ।",
    passwordHint: "कम्तीमा ८ अक्षर, एउटा अक्षर र एउटा अंक।",
    bedrooms: "शयनकक्ष",
    rooms: "कोठा",
    bathAttached: "संलग्न बाथरूम",
    bathCommon: "साझा बाथरूम",
    bathrooms: "स्नानघर",
    size: "आकार",
    negotiable: "मोलमोलाइ हुन्छ",
    parking: "पार्किङ",
    furnishedFull: "फर्निस्ड",
    semi: "अर्ध फर्निस्ड",
    unfurnished: "बिना फर्निचर",
    devLink: "विकास रिसेट लिंक",
    checkProfile: "नाम कम्तीमा २ अक्षर र फोन कम्तीमा ७ अक्षर हुनुपर्छ।",
    mine: "तपाईं",
    theirs: "अर्को पक्ष",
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
    unavailable: "This property is unavailable or has expired.",
    openSite: "Open on the website",
    resetStarted: "If an account exists, reset has started. Email delivery is not confirmed.",
    offline: "The server did not connect. Check the internet or the app server address.",
    rent: "Rent",
    sale: "Sale",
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
    businessMissing: "This business is unavailable.",
    offerMissing: "This offer is unavailable.",
    whatsapp: "WhatsApp",
    address: "Address",
    bio: "About",
    marketingOn: "Email notices are on",
    marketingOff: "Email notices are off",
    contactPref: "Contact preference",
    unread: "Unread",
    read: "Read",
    weakPassword: "Use at least 8 characters with a letter and a number.",
    mismatch: "The passwords need to match.",
    needMessage: "The message is too short.",
    passwordHint: "At least 8 characters, with a letter and a number.",
    bedrooms: "Bedrooms",
    rooms: "room",
    bathAttached: "Attached bath",
    bathCommon: "Common bath",
    bathrooms: "Bathrooms",
    size: "Size",
    negotiable: "Negotiable",
    parking: "Parking",
    furnishedFull: "Furnished",
    semi: "Semi-furnished",
    unfurnished: "Unfurnished",
    devLink: "Development reset link",
    checkProfile: "Name needs 2 characters and phone needs 7 characters.",
    mine: "You",
    theirs: "Other",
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

export function money(amount: number, currency: string, locale: Locale = "ne") {
  try {
    return new Intl.NumberFormat(locale === "en" ? "en-NP" : "ne-NP", { style: "currency", currency: currency || "NPR", maximumFractionDigits: 0 }).format(amount);
  } catch {
    return `${currency || "NPR"} ${amount}`;
  }
}

export function when(value: string, locale: Locale = "ne") {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(locale === "en" ? "en-NP" : "ne-NP", { timeZone: "Asia/Kathmandu", dateStyle: "medium", timeStyle: "short" }).format(date);
}

function problem(reason: unknown, locale: Locale) {
  if (reason instanceof ApiError) return reason.message;
  if (reason instanceof Error && /network|failed to fetch|network request failed/i.test(reason.message)) return text[locale].offline;
  return text[locale].offline;
}

async function picture(url: string | null | undefined, base: string) {
  return mediaUrl(url, base);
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
      <BrandMark />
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
  bathroomType?: "ATTACHED" | "COMMON" | null;
  category?: { slug?: string };
  size?: string | null;
  parking?: boolean;
  furnished?: string;
  negotiable?: boolean;
  canContact?: boolean;
  contactPhone?: string | null;
  ownerPublic?: { name: string };
};

export function PropertyDetail({ id, locale, signedIn, onBack, onNeedLogin, onSaved }: { id: string; locale: Locale; signedIn: boolean; onBack: () => void; onNeedLogin: () => void; onSaved?: (id: string, saved: boolean) => void }) {
  const copy = text[locale];
  const [item, setItem] = useState<Detail | null>(null);
  const [base, setBase] = useState("");
  const [photo, setPhoto] = useState("");
  const [message, setMessage] = useState("");
  const [note, setNote] = useState("");
  const [saved, setSaved] = useState(false);
  const [pending, setPending] = useState(true);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    let live = true;
    Promise.all([apiBase(), api<{ property: Detail | null }>(`/api/properties/${encodeURIComponent(id)}`)])
      .then(async ([origin, data]) => {
        if (!live) return;
        setBase(origin);
        setItem(data.property);
        const first = data.property?.images?.find((image) => !image.isVideo)?.url || data.property?.coverUrl;
        setPhoto(await picture(first, origin));
        if (data.property && signedIn) {
          const favorites = await api<{ items: { id: string }[] }>("/api/favorites").catch(() => ({ items: [] }));
          setSaved(favorites.items.some((row) => row.id === data.property?.id));
        }
        setPending(false);
      })
      .catch((reason) => {
        if (!live) return;
        setNote(problem(reason, locale));
        setPending(false);
      });
    return () => { live = false; };
  }, [id, locale, signedIn]);

  if (pending) return <View style={styles.pad}><ActivityIndicator color="#0f5c56" /><Text style={styles.muted}>{copy.loading}</Text></View>;
  if (!item) return (
    <View style={styles.pad}>
      <Pressable onPress={onBack}><Text style={styles.link}>{copy.back}</Text></Pressable>
      <Text style={styles.muted}>{note || copy.unavailable}</Text>
      {base ? <Pressable style={styles.secondary} onPress={() => void Linking.openURL(`${base}/property/${encodeURIComponent(id)}`)}><Text>{copy.openSite}</Text></Pressable> : null}
    </View>
  );
  const photos = (item.images || []).filter((image) => !image.isVideo);
  const city = locale === "en" ? item.city?.name || item.city?.nameNe : item.city?.nameNe || item.city?.name;
  const place = [item.areaName, city].filter(Boolean).join(", ");
  return (
    <ScrollView contentContainerStyle={styles.pad} keyboardShouldPersistTaps="handled">
      <Pressable onPress={onBack}><Text style={styles.link}>{copy.back}</Text></Pressable>
      {photo ? <Image source={{ uri: photo }} style={styles.hero} /> : <Text style={styles.muted}>{copy.noPhoto}</Text>}
      <Text style={styles.h1}>{item.title}</Text>
      <Text style={styles.price}>{money(item.price, item.currency, locale)}{item.listingType === "RENT" ? ` ${copy.month}` : ""}</Text>
      {place ? <Text style={styles.muted}>{place}</Text> : null}
      <Text style={styles.muted}>{[item.listingType === "RENT" ? copy.rent : copy.sale, item.bedrooms ? `${item.bedrooms} ${item.category?.slug === "room-rent" ? copy.rooms : copy.bedrooms}` : "", item.category?.slug === "room-rent" ? (item.bathroomType === "ATTACHED" ? copy.bathAttached : item.bathroomType === "COMMON" ? copy.bathCommon : "") : item.bathrooms ? `${item.bathrooms} ${copy.bathrooms}` : "", item.size ? `${copy.size} ${item.size}` : "", item.parking ? copy.parking : "", item.furnished && item.furnished !== "NOT_APPLICABLE" ? (item.furnished === "FURNISHED" ? copy.furnishedFull : item.furnished === "SEMI_FURNISHED" ? copy.semi : item.furnished === "UNFURNISHED" ? copy.unfurnished : item.furnished) : "", item.negotiable ? copy.negotiable : ""].filter(Boolean).join(" · ")}</Text>
      {item.ownerPublic?.name ? <Text style={styles.muted}>{item.ownerPublic.name}</Text> : null}
      {item.description ? <Text style={styles.body}>{item.description}</Text> : null}
      <Text style={styles.h2}>{copy.photos}</Text>
      <FlatList
        horizontal
        data={photos}
        keyExtractor={(image) => image.id}
        ListEmptyComponent={<Text style={styles.muted}>{copy.noPhoto}</Text>}
        renderItem={({ item: image }) => {
          const uri = mediaUrl(image.url, base);
          return (
            <Pressable onPress={() => setPhoto(uri)}>
              <Image source={{ uri }} style={[styles.thumb, photo === uri && styles.thumbOn]} />
            </Pressable>
          );
        }}
      />
      <Pressable style={styles.secondary} onPress={() => {
        if (!signedIn) { onNeedLogin(); return; }
        void api<{ saved: boolean }>("/api/favorites", { method: "POST", body: { propertyId: item.id } })
          .then((data) => { setSaved(data.saved); onSaved?.(item.id, data.saved); })
          .catch((reason) => setNote(problem(reason, locale)));
      }}><Text>{saved ? copy.saved : copy.save}</Text></Pressable>
      {item.canContact ? (
        <View>
          <Text style={styles.h2}>{copy.ask}</Text>
          <TextInput value={message} onChangeText={setMessage} placeholder={copy.message} placeholderTextColor={theme.muted} style={styles.input} />
          <Pressable style={styles.button} disabled={sending} onPress={() => {
            if (message.trim().length < 5) { setNote(copy.needMessage); return; }
            setSending(true);
            void api("/api/inquiries", { method: "POST", body: { propertyId: item.id, message, preferredContact: "MESSAGES" } })
              .then(() => { setMessage(""); setNote(copy.sent); })
              .catch((reason) => setNote(problem(reason, locale)))
              .finally(() => setSending(false));
          }}><Text style={styles.buttonText}>{sending ? copy.loading : copy.submit}</Text></Pressable>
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
          <Text style={styles.muted}>{item.reference} · {statusLabel(item.status, locale)}</Text>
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
      {item?.messages.map((row) => (
        <View key={row.id} style={[styles.bubble, row.mine ? styles.bubbleMine : styles.bubbleTheirs]}>
          <Text style={styles.meta}>{row.mine ? copy.mine : copy.theirs}</Text>
          <Text style={styles.body}>{row.body}</Text>
          <Text style={styles.muted}>{when(row.createdAt, locale)}</Text>
        </View>
      ))}
      <TextInput value={message} onChangeText={setMessage} placeholder={copy.reply} placeholderTextColor={theme.muted} style={styles.input} />
      <Pressable style={styles.button} onPress={() => {
        if (message.trim().length < 1) { setNote(copy.needMessage); return; }
        void api(`/api/inquiries/${id}/messages`, { method: "POST", body: { message } })
          .then(() => { setMessage(""); setNote(""); load(); })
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
    api<{ items: Notice[] }>(`/api/notifications?locale=${locale}`).then((data) => {
      setItems(data.items);
      const ids = data.items.filter((item) => !item.readAt).map((item) => item.id);
      if (!ids.length) return;
      void api("/api/notifications", { method: "POST", body: { ids } })
        .then(() => setItems((rows) => rows.map((row) => ids.includes(row.id) ? { ...row, readAt: new Date().toISOString() } : row)))
        .catch(() => undefined);
    }).catch((reason) => setNote(problem(reason, locale)));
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
          <Text style={styles.muted}>{when(item.createdAt, locale)} · {item.readAt ? copy.read : copy.unread}</Text>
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
          <Text style={styles.muted}>{item.requestCode} · {statusLabel(item.status, locale)}</Text>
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
  const [good, setGood] = useState(false);
  const [pending, setPending] = useState(false);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    api<{ account: { name: string; phone: string; whatsapp: string; address: string; bio: string; contactPreference: string; marketingEmail: boolean } }>("/api/account").then((data) => {
      setName(data.account.name);
      setPhone(data.account.phone);
      setWhatsapp(data.account.whatsapp || "");
      setAddress(data.account.address || "");
      setBio(data.account.bio || "");
      setContactPreference(data.account.contactPreference || "");
      setMarketingEmail(data.account.marketingEmail === true);
      setLoading(false);
    }).catch((reason) => { setNote(problem(reason, locale)); setGood(false); setLoading(false); });
  }, [locale]);
  return (
    <ScrollView contentContainerStyle={styles.pad} keyboardShouldPersistTaps="handled">
      <Pressable onPress={onBack}><Text style={styles.link}>{copy.back}</Text></Pressable>
      <Text style={styles.h1}>{copy.account}</Text>
      <View style={styles.row}>
        <Pressable style={[styles.chip, locale === "ne" && styles.chipOn]} onPress={() => onLocale("ne")}><Text style={locale === "ne" ? styles.chipTextOn : styles.chipText}>नेपाली</Text></Pressable>
        <Pressable style={[styles.chip, locale === "en" && styles.chipOn]} onPress={() => onLocale("en")}><Text style={locale === "en" ? styles.chipTextOn : styles.chipText}>English</Text></Pressable>
      </View>
      {loading ? <ActivityIndicator color={theme.brand} /> : null}
      <TextInput value={name} onChangeText={setName} placeholder={copy.name} placeholderTextColor={theme.muted} style={styles.input} />
      <TextInput value={phone} onChangeText={setPhone} placeholder={copy.phone} placeholderTextColor={theme.muted} keyboardType="phone-pad" style={styles.input} />
      <TextInput value={whatsapp} onChangeText={setWhatsapp} placeholder={copy.whatsapp} placeholderTextColor={theme.muted} keyboardType="phone-pad" style={styles.input} />
      <TextInput value={address} onChangeText={setAddress} placeholder={copy.address} placeholderTextColor={theme.muted} style={styles.input} />
      <TextInput value={bio} onChangeText={setBio} placeholder={copy.bio} placeholderTextColor={theme.muted} multiline style={[styles.input, styles.area]} />
      <TextInput value={contactPreference} onChangeText={setContactPreference} placeholder={copy.contactPref} placeholderTextColor={theme.muted} style={styles.input} />
      <Pressable style={[styles.chip, marketingEmail && styles.chipOn]} onPress={() => setMarketingEmail(!marketingEmail)}><Text style={marketingEmail ? styles.chipTextOn : styles.chipText}>{marketingEmail ? copy.marketingOn : copy.marketingOff}</Text></Pressable>
      <Pressable style={styles.button} disabled={pending} onPress={() => {
        if (name.trim().length < 2 || phone.trim().length < 7) { setGood(false); setNote(copy.checkProfile); return; }
        setPending(true);
        void api("/api/account", { method: "PATCH", body: { name, phone, locale, whatsapp, address, bio, contactPreference, marketingEmail } })
          .then(() => { setGood(true); setNote(copy.savedOk); })
          .catch((reason) => { setGood(false); setNote(problem(reason, locale)); })
          .finally(() => setPending(false));
      }}><Text style={styles.buttonText}>{pending ? copy.loading : copy.submit}</Text></Pressable>
      <Text style={styles.h2}>{copy.password}</Text>
      <Text style={styles.muted}>{copy.passwordHint}</Text>
      <Field value={currentPassword} onChange={setCurrentPassword} placeholder={copy.current} secure locale={locale} />
      <Field value={newPassword} onChange={setNewPassword} placeholder={copy.password} secure locale={locale} />
      <Pressable style={styles.secondary} disabled={pending} onPress={() => {
        const problemCode = changePasswordProblem(currentPassword, newPassword);
        if (problemCode) { setGood(false); setNote(problemCode === "password" ? copy.current : copy.weakPassword); return; }
        setPending(true);
        void api<{ token: string }>("/api/account", { method: "POST", body: { currentPassword, newPassword } }).then(async (data) => {
          const { setToken } = await import("./api");
          if (data.token) await setToken(data.token);
          setCurrentPassword("");
          setNewPassword("");
          setGood(true);
          setNote(copy.savedOk);
        }).catch((reason) => { setGood(false); setNote(problem(reason, locale)); }).finally(() => setPending(false));
      }}><Text>{pending ? copy.loading : copy.submit}</Text></Pressable>
      {note ? <Text style={good ? styles.ok : styles.error}>{note}</Text> : null}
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
  const [good, setGood] = useState(false);
  const [pending, setPending] = useState(false);
  return (
    <ScrollView contentContainerStyle={styles.pad} keyboardShouldPersistTaps="handled">
      <Pressable onPress={onBack}><Text style={styles.link}>{copy.back}</Text></Pressable>
      <Text style={styles.h1}>{copy.forgot}</Text>
      <TextInput value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder={copy.email} placeholderTextColor={theme.muted} style={styles.input} />
      <Pressable style={styles.button} disabled={pending} onPress={() => {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { setGood(false); setNote(copy.email); return; }
        setPending(true);
        void api<{ ok: boolean; devLink?: string }>("/api/auth/forgot", { method: "POST", body: { email } })
          .then((data) => { setGood(true); setNote(data.devLink ? `${copy.resetStarted}\n${copy.devLink}: ${data.devLink}` : copy.resetStarted); })
          .catch((reason) => { setGood(false); setNote(problem(reason, locale)); })
          .finally(() => setPending(false));
      }}><Text style={styles.buttonText}>{pending ? copy.loading : copy.submit}</Text></Pressable>
      <Text style={styles.h2}>{copy.reset}</Text>
      <Text style={styles.muted}>{copy.passwordHint}</Text>
      <TextInput value={token} onChangeText={setToken} autoCapitalize="none" placeholder={copy.token} placeholderTextColor={theme.muted} style={styles.input} />
      <Field value={password} onChange={setPassword} placeholder={copy.password} secure locale={locale} />
      <Field value={confirmPassword} onChange={setConfirmPassword} placeholder={copy.confirm} secure locale={locale} />
      <Pressable style={styles.secondary} disabled={pending} onPress={() => {
        const code = resetToken(token);
        if (!/^[a-f0-9]{64}$/.test(code)) { setGood(false); setNote(copy.token); return; }
        const problemCode = pairProblem(password, confirmPassword);
        if (problemCode) { setGood(false); setNote(problemCode === "mismatch" ? copy.mismatch : copy.weakPassword); return; }
        setPending(true);
        void api("/api/auth/reset", { method: "POST", body: { token: code, password, confirmPassword } })
          .then(() => { setGood(true); setNote(copy.savedOk); })
          .catch((reason) => { setGood(false); setNote(problem(reason, locale)); })
          .finally(() => setPending(false));
      }}><Text>{pending ? copy.loading : copy.submit}</Text></Pressable>
      {note ? <Text style={good ? styles.ok : styles.error}>{note}</Text> : null}
    </ScrollView>
  );
}

export function BusinessView({ id, locale, onBack }: { id: string; locale: Locale; onBack: () => void }) {
  const copy = text[locale];
  const [item, setItem] = useState<{ name: string; description?: string; phone?: string | null; coverUrl?: string | null; category?: { nameNe: string; nameEn?: string } | null; city?: { name?: string; nameNe?: string } | null; openingHours?: string | null; address?: string | null } | null>(null);
  const [base, setBase] = useState("");
  const [note, setNote] = useState("");
  const [pending, setPending] = useState(true);
  useEffect(() => {
    let live = true;
    Promise.all([apiBase(), api<{ business: typeof item }>(`/api/businesses/${encodeURIComponent(id)}`)])
      .then(([origin, data]) => { if (!live) return; setBase(origin); setItem(data.business); setPending(false); })
      .catch((reason) => { if (!live) return; setNote(problem(reason, locale)); setPending(false); });
    return () => { live = false; };
  }, [id, locale]);
  if (pending) return <View style={styles.pad}><ActivityIndicator color={theme.brand} /><Text style={styles.muted}>{copy.loading}</Text></View>;
  if (!item) return <View style={styles.pad}><Pressable onPress={onBack}><Text style={styles.link}>{copy.back}</Text></Pressable><Text style={styles.muted}>{note || copy.businessMissing}</Text>{base ? <Pressable style={styles.secondary} onPress={() => void Linking.openURL(`${base}/business/${encodeURIComponent(id)}`)}><Text>{copy.openSite}</Text></Pressable> : null}</View>;
  const city = locale === "en" ? item.city?.name || item.city?.nameNe : item.city?.nameNe || item.city?.name;
  return (
    <ScrollView contentContainerStyle={styles.pad} keyboardShouldPersistTaps="handled">
      <Pressable onPress={onBack}><Text style={styles.link}>{copy.back}</Text></Pressable>
      {item.coverUrl ? <Image source={{ uri: mediaUrl(item.coverUrl, base) }} style={styles.hero} /> : null}
      <Text style={styles.h1}>{item.name}</Text>
      <Text style={styles.muted}>{[locale === "en" ? item.category?.nameEn || item.category?.nameNe : item.category?.nameNe, city].filter(Boolean).join(" · ")}</Text>
      {item.description ? <Text style={styles.body}>{item.description}</Text> : null}
      {item.address ? <Text style={styles.muted}>{item.address}</Text> : null}
      {item.openingHours ? <Text style={styles.muted}>{item.openingHours}</Text> : null}
      {item.phone ? <Text style={styles.muted}>{item.phone}</Text> : null}
    </ScrollView>
  );
}

export function PostView({ id, locale, onBack, onBusiness }: { id: string; locale: Locale; onBack: () => void; onBusiness: (id: string) => void }) {
  const copy = text[locale];
  const [item, setItem] = useState<{ title: string; description?: string; excerpt?: string; businessName?: string; businessSlug?: string; coverUrl?: string | null } | null>(null);
  const [base, setBase] = useState("");
  const [note, setNote] = useState("");
  const [pending, setPending] = useState(true);
  useEffect(() => {
    let live = true;
    Promise.all([apiBase(), api<{ post: typeof item }>(`/api/posts/${encodeURIComponent(id)}`)])
      .then(([origin, data]) => { if (!live) return; setBase(origin); setItem(data.post); setPending(false); })
      .catch((reason) => { if (!live) return; setNote(problem(reason, locale)); setPending(false); });
    return () => { live = false; };
  }, [id, locale]);
  if (pending) return <View style={styles.pad}><ActivityIndicator color={theme.brand} /><Text style={styles.muted}>{copy.loading}</Text></View>;
  if (!item) return <View style={styles.pad}><Pressable onPress={onBack}><Text style={styles.link}>{copy.back}</Text></Pressable><Text style={styles.muted}>{note || copy.offerMissing}</Text>{base ? <Pressable style={styles.secondary} onPress={() => void Linking.openURL(`${base}/offers/${encodeURIComponent(id)}`)}><Text>{copy.openSite}</Text></Pressable> : null}</View>;
  return (
    <ScrollView contentContainerStyle={styles.pad}>
      <Pressable onPress={onBack}><Text style={styles.link}>{copy.back}</Text></Pressable>
      {item.coverUrl ? <Image source={{ uri: mediaUrl(item.coverUrl, base) }} style={styles.hero} /> : null}
      <Text style={styles.h1}>{item.title}</Text>
      {item.businessName ? <Pressable onPress={() => item.businessSlug && onBusiness(item.businessSlug)}><Text style={styles.link}>{item.businessName}</Text></Pressable> : null}
      <Text style={styles.body}>{item.description || item.excerpt || ""}</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  pad: { padding: theme.pad, gap: theme.gap, paddingBottom: 28 },
  kicker: { color: theme.brand, letterSpacing: 0.4, fontSize: 12, fontWeight: "800" },
  h1: { fontSize: 28, fontWeight: "800", color: theme.ink },
  h2: { marginTop: 12, fontSize: 18, fontWeight: "800", color: theme.ink },
  body: { color: theme.ink, lineHeight: 22 },
  muted: { color: theme.muted, lineHeight: 20 },
  meta: { color: theme.brand, fontSize: 12, fontWeight: "700" },
  error: { color: theme.danger, lineHeight: 20 },
  ok: { color: theme.ok, lineHeight: 20 },
  link: { color: theme.brand, marginVertical: 8, fontWeight: "800" },
  price: { color: theme.brand, fontSize: 24, fontWeight: "800" },
  card: { backgroundColor: theme.card, borderRadius: theme.radius, padding: 14, borderWidth: 1, borderColor: theme.line, gap: 4 },
  cardTitle: { fontSize: 16, fontWeight: "700", color: theme.ink },
  input: { backgroundColor: theme.card, borderWidth: 1, borderColor: theme.line, borderRadius: 14, paddingHorizontal: 14, minHeight: theme.touch, color: theme.ink },
  area: { minHeight: 96, paddingVertical: 12, textAlignVertical: "top" },
  button: { backgroundColor: theme.brand, borderRadius: 999, minHeight: theme.touch, paddingVertical: 12, alignItems: "center", justifyContent: "center", marginTop: 8 },
  buttonText: { color: theme.brandInk, fontWeight: "700" },
  secondary: { borderWidth: 1, borderColor: theme.line, borderRadius: 999, minHeight: theme.touch, paddingVertical: 12, alignItems: "center", justifyContent: "center", marginTop: 8, backgroundColor: theme.card },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { borderRadius: 999, minHeight: 36, paddingHorizontal: 12, alignItems: "center", justifyContent: "center", backgroundColor: theme.card, borderWidth: 1, borderColor: theme.line },
  chipOn: { backgroundColor: theme.brand, borderColor: theme.brand },
  chipText: { color: theme.ink, fontWeight: "600" },
  chipTextOn: { color: theme.brandInk, fontWeight: "700" },
  hero: { width: "100%", aspectRatio: 4 / 3, borderRadius: 18, backgroundColor: theme.line },
  thumb: { width: 96, height: 72, borderRadius: 12, marginRight: 8, backgroundColor: theme.line },
  thumbOn: { borderWidth: 3, borderColor: theme.brand },
  bubble: { borderRadius: 16, padding: 12, gap: 4, maxWidth: "92%" },
  bubbleMine: { alignSelf: "flex-end", backgroundColor: "#e7f4f1" },
  bubbleTheirs: { alignSelf: "flex-start", backgroundColor: theme.card, borderWidth: 1, borderColor: theme.line },
});
