import { cleanHex } from "@/lib/theme";

export const FONTS = [
  ["noto-sans", "Noto Sans Devanagari"],
  ["noto-serif", "Noto Serif Devanagari"],
  ["mukta", "Mukta"],
  ["hind", "Hind"],
  ["outfit", "Outfit"],
] as const;

const FONT_KEYS = new Set<string>(FONTS.map(([key]) => key));
const FAMILY: Record<string, string> = {
  "noto-sans": "var(--font-sans)",
  "noto-serif": "var(--font-serif)",
  mukta: "var(--font-mukta)",
  hind: "var(--font-hind)",
  outfit: "var(--font-outfit)",
};
const SIZES = new Set(["2rem", "2.5rem", "3rem", "3.75rem", "4.5rem"]);
const SUB_SIZES = new Set(["1rem", "1.125rem", "1.25rem", "1.5rem", "1.65rem", "1.85rem"]);
const BODY_SIZES = new Set(["0.875rem", "0.95rem", "1rem", "1.05rem", "1.125rem"]);
const SECTION_TITLES = new Set(["1.25rem", "1.35rem", "1.5rem", "1.65rem", "1.85rem", "2rem"]);
const SECTION_SUBS = new Set(["0.875rem", "0.95rem", "1rem", "1.125rem"]);
const CARD_TITLES = new Set(["0.95rem", "1.0625rem", "1.125rem", "1.25rem"]);
const CARD_PRICES = new Set(["1rem", "1.125rem", "1.2rem", "1.35rem"]);
const BUTTON_SIZES = new Set(["0.75rem", "0.8125rem", "0.875rem", "1rem"]);
const WEIGHTS = new Set(["400", "500", "600", "700"]);
const LINES = new Set(["1.15", "1.35", "1.45", "1.5", "1.55", "1.7"]);
const TRACKING = new Set(["-0.03em", "-0.02em", "-0.01em", "0em", "0.04em", "0.12em"]);
const SECTION_TYPES = ["hero", "categories", "rent", "sale", "featured", "latest", "locations", "businesses", "offers", "openings", "relocated", "sponsoredProperties", "sponsoredBusinesses", "why", "promote", "video", "custom"] as const;
export type SectionType = (typeof SECTION_TYPES)[number];
const PROPERTY_CARD_TYPES = new Set<SectionType>(["rent", "sale", "featured", "latest", "sponsoredProperties"]);

export type NavItem = { id: string; href: string; labelEn: string; labelNe: string; visible: boolean; system: boolean };
export type HeaderSlide = { id: string; image: string; href: string; altEn: string; altNe: string; visible: boolean };
export type HeroChip = { id: string; icon: string; labelEn: string; labelNe: string };
export type HeroSlide = {
  id: string;
  name: string;
  visible: boolean;
  desktop: boolean;
  mobile: boolean;
  image: string;
  mobileImage: string;
  imagePosition: string;
  imagePositionMobile: string;
  imageSize: "cover" | "contain";
  overlay: string;
  overlayOpacity: number;
  badgeEn: string;
  badgeNe: string;
  headingEn: string;
  headingNe: string;
  highlightEn: string;
  highlightNe: string;
  highlightColor: string;
  subEn: string;
  subNe: string;
  align: "left" | "center";
  contentWidth: number;
  headingSize: string;
  headingWeight: string;
  headingColor: string;
  textColor: string;
  showSearch: boolean;
  searchButtonEn: string;
  searchButtonNe: string;
  showButton: boolean;
  buttonEn: string;
  buttonNe: string;
  buttonHref: string;
  buttonBg: string;
  buttonColor: string;
  buttonBorder: string;
  buttonIcon: string;
  chips: HeroChip[];
};
export type HeroSliderConfig = {
  enabled: boolean;
  autoplay: boolean;
  interval: number;
  height: number;
  heightDesktop: number;
  heightTablet: number;
  heightMobile: number;
  minHeightDesktop: number;
  minHeightMobile: number;
  slides: HeroSlide[];
};
export const CARD_FIELDS = ["image", "badge", "type", "title", "location", "price", "bedrooms", "bathrooms", "area", "posted", "verified", "button"] as const;
export type CardField = (typeof CARD_FIELDS)[number];
export type CardLayout = {
  columnsDesktop: number;
  columnsTablet: number;
  columnsMobile: number;
  style: "glass" | "solid" | "outline";
  background: string;
  border: string;
  radius: string;
  shadow: "none" | "soft" | "strong";
  gap: string;
  padding: string;
  imageRatio: "16/10" | "4/3" | "1/1" | "3/2";
  imageRadius: string;
  imageMode: "smart" | "blur" | "cover" | "contain" | "center";
  imageHeightDesktop: number;
  imageHeightMobile: number;
  imageBlur: number;
  imageDim: number;
  imageFit: "cover" | "contain";
  imagePosition: string;
  fields: CardField[];
  priceSize: string;
  priceColor: string;
  showRentPeriod: boolean;
  buttonLabelEn: string;
  buttonLabelNe: string;
  buttonColor: string;
  buttonStyle: "text" | "solid" | "outline";
  showButton: boolean;
  mobileLayout: "one" | "two";
};
export type TypeMobile = {
  headingSize: string;
  sectionTitle: string;
  sectionSub: string;
  cardTitle: string;
  cardPrice: string;
  bodySize: string;
  buttonSize: string;
  lineHeight: string;
  letterSpacing: string;
};
export type FooterLink = { id: string; href: string; labelEn: string; labelNe: string };
export type FooterColumn = { id: string; titleEn: string; titleNe: string; kind: "links" | "categories"; links: FooterLink[] };
export const TILE_STYLES = ["photo", "name", "tile", "row"] as const;
export type TileStyle = (typeof TILE_STYLES)[number];
export type HomeSection = {
  id: string;
  type: SectionType;
  visible: boolean;
  desktop: boolean;
  mobile: boolean;
  tileStyle: TileStyle;
  headingEn: string;
  headingNe: string;
  subEn: string;
  subNe: string;
  buttonEn: string;
  buttonNe: string;
  href: string;
  bg: string;
  image: string;
  descriptionEn: string;
  descriptionNe: string;
  spacing: "compact" | "normal" | "loose";
  width: "contained" | "full";
  cards?: CardLayout;
};
export type LayoutConfig = {
  type: {
    primary: string;
    secondary: string;
    headingEn: string;
    headingNe: string;
    body: string;
    headingSize: string;
    subSize: string;
    bodySize: string;
    headingWeight: string;
    bodyWeight: string;
    lineHeight: string;
    letterSpacing: string;
    headingColor: string;
    bodyColor: string;
    sectionTitle: string;
    sectionSub: string;
    cardTitle: string;
    cardPrice: string;
    buttonSize: string;
    mobile: TypeMobile;
  };
  header: {
    background: string;
    transparent: boolean;
    opacity: number;
    height: number;
    sticky: boolean;
    logoSize: number;
    logo: string;
    showName: boolean;
    buttonStyle: "solid" | "outline";
    mobileStyle: "menu" | "sheet";
    items: NavItem[];
    slider: {
      enabled: boolean;
      homeOnly: boolean;
      height: number;
      interval: number;
      slides: HeaderSlide[];
    };
    showContact: boolean;
    contactPhone: string;
    contactEmail: string;
    contactPlace: string;
    showCta: boolean;
    ctaEn: string;
    ctaNe: string;
    ctaHref: string;
  };
  heroSlider: HeroSliderConfig;
  footer: {
    showLogo: boolean;
    logo: string;
    headingEn: string;
    headingNe: string;
    descriptionEn: string;
    descriptionNe: string;
    copyright: string;
    phone: string;
    email: string;
    address: string;
    facebook: string;
    instagram: string;
    youtube: string;
    background: string;
    text: string;
    muted: string;
    columns: FooterColumn[];
  };
  sections: HomeSection[];
};
export type MediaInfo = { url: string; category: string; description: string };
export type HistoryEntry = { at: string; actor: string; summary: string };

export function defaultCardLayout(): CardLayout {
  return {
    columnsDesktop: 3,
    columnsTablet: 2,
    columnsMobile: 2,
    mobileLayout: "two",
    style: "glass",
    background: "",
    border: "",
    radius: "1.15rem",
    shadow: "soft",
    gap: "1rem",
    padding: "1rem",
    imageRatio: "16/10",
    imageRadius: "0",
    imageMode: "smart",
    imageHeightDesktop: 0,
    imageHeightMobile: 0,
    imageBlur: 18,
    imageDim: 38,
    imageFit: "contain",
    imagePosition: "center",
    fields: [...CARD_FIELDS],
    priceSize: "",
    priceColor: "",
    showRentPeriod: true,
    buttonLabelEn: "",
    buttonLabelNe: "",
    buttonColor: "",
    buttonStyle: "text",
    showButton: true,
  };
}

const section = (type: SectionType, headingEn: string, headingNe: string, href: string, buttonEn = "See all", buttonNe = "सबै हेर्नुहोस्", subEn = "", subNe = ""): HomeSection => ({
  id: type,
  type,
  visible: true,
  desktop: true,
  mobile: true,
  headingEn,
  headingNe,
  subEn,
  subNe,
  buttonEn,
  buttonNe,
  href,
  bg: "",
  image: "",
  descriptionEn: "",
  descriptionNe: "",
  spacing: "normal",
  width: "contained",
  tileStyle: "photo",
});

export function defaultLayout(): LayoutConfig {
  return {
    type: {
      primary: "outfit",
      secondary: "noto-sans",
      headingEn: "outfit",
      headingNe: "noto-sans",
      body: "noto-sans",
      headingSize: "3.15rem",
      subSize: "1.65rem",
      bodySize: "1rem",
      headingWeight: "700",
      bodyWeight: "400",
      lineHeight: "1.55",
      letterSpacing: "-0.02em",
      headingColor: "",
      bodyColor: "",
      sectionTitle: "1.65rem",
      sectionSub: "0.95rem",
      cardTitle: "1.0625rem",
      cardPrice: "1.2rem",
      buttonSize: "0.875rem",
      mobile: {
        headingSize: "2rem",
        sectionTitle: "1.35rem",
        sectionSub: "0.875rem",
        cardTitle: "0.95rem",
        cardPrice: "1.05rem",
        bodySize: "0.95rem",
        buttonSize: "0.8125rem",
        lineHeight: "1.5",
        letterSpacing: "0em",
      },
    },
    header: {
      background: "",
      transparent: true,
      opacity: 72,
      height: 68,
      sticky: true,
      logoSize: 36,
      logo: "",
      showName: true,
      buttonStyle: "solid",
      mobileStyle: "menu",
      slider: {
        enabled: false,
        homeOnly: false,
        height: 180,
        interval: 5,
        slides: [],
      },
      showContact: true,
      contactPhone: "",
      contactEmail: "",
      contactPlace: "Kathmandu, Nepal",
      showCta: true,
      ctaEn: "List Your Property",
      ctaNe: "आफ्नो सम्पत्ति सूचीबद्ध गर्नुहोस्",
      ctaHref: "/dashboard/properties/new",
      items: [
        { id: "home", href: "/", labelEn: "Home", labelNe: "गृहपृष्ठ", visible: true, system: true },
        { id: "rent", href: "/rent", labelEn: "Rent", labelNe: "भाडा", visible: true, system: true },
        { id: "buy", href: "/buy", labelEn: "Buy", labelNe: "किन्न", visible: true, system: true },
        { id: "businesses", href: "/businesses", labelEn: "Businesses", labelNe: "व्यवसाय", visible: true, system: true },
        { id: "offers", href: "/offers", labelEn: "Offers", labelNe: "अफर", visible: true, system: true },
        { id: "promote", href: "/promote-business", labelEn: "Promote Your Business", labelNe: "व्यवसाय प्रवर्द्धन", visible: true, system: true },
      ],
    },
    footer: {
      showLogo: true,
      logo: "",
      headingEn: "KhojSewa",
      headingNe: "KhojSewa",
      descriptionEn: "Properties, local businesses, and promotions in one place.",
      descriptionNe: "सम्पत्ति, स्थानीय व्यवसाय र प्रवर्द्धन एकै ठाउँमा।",
      copyright: "© {year} {name}",
      phone: "",
      email: "",
      address: "Nepal · Asia/Kathmandu · NPR",
      facebook: "",
      instagram: "",
      youtube: "",
      background: "",
      text: "",
      muted: "",
      columns: [
        { id: "explore", titleEn: "Explore", titleNe: "खोज", kind: "links", links: [
          { id: "f-home", href: "/", labelEn: "Home", labelNe: "गृहपृष्ठ" },
          { id: "f-rent", href: "/rent", labelEn: "Rent", labelNe: "भाडा" },
          { id: "f-buy", href: "/buy", labelEn: "Buy", labelNe: "किन्न" },
          { id: "f-biz", href: "/businesses", labelEn: "Businesses", labelNe: "व्यवसाय" },
          { id: "f-offers", href: "/offers", labelEn: "Offers", labelNe: "अफर" },
        ] },
        { id: "categories", titleEn: "Categories", titleNe: "श्रेणी", kind: "categories", links: [] },
        { id: "account", titleEn: "Account", titleNe: "खाता", kind: "links", links: [
          { id: "f-promote", href: "/promote-business", labelEn: "Promote Your Business", labelNe: "व्यवसाय प्रवर्द्धन" },
          { id: "f-video", href: "/request-video", labelEn: "Request a video", labelNe: "भिडियो अनुरोध" },
          { id: "f-register", href: "/register", labelEn: "Register", labelNe: "दर्ता" },
          { id: "f-login", href: "/login", labelEn: "Login", labelNe: "प्रवेश" },
        ] },
      ],
    },
    heroSlider: defaultHeroSlider(),
    sections: [
      section("hero", "Homepage hero", "गृहपृष्ठ हिरो", "/"),
      section("categories", "Property categories", "सम्पत्तिको श्रेणी", "/properties", "See all", "सबै हेर्नुहोस्", "Find homes, rooms, land and commercial spaces.", "घर, कोठा, जग्गा र व्यावसायिक ठाउँ खोज्नुहोस्।"),
      { ...section("rent", "Newly Listed Properties for Rent", "भाडाका नयाँ सूचीबद्ध सम्पत्ति", "/rent", "View All Rental Properties", "सबै भाडाका सम्पत्ति हेर्नुहोस्", "Explore the latest rental properties available across Nepal.", "नेपालभर उपलब्ध पछिल्ला भाडाका सम्पत्ति हेर्नुहोस्।"), cards: defaultCardLayout() },
      { ...section("sale", "Newly Listed Properties for Sale", "बिक्रीका नयाँ सूचीबद्ध सम्पत्ति", "/buy", "View All Properties for Sale", "सबै बिक्रीका सम्पत्ति हेर्नुहोस्", "Discover the latest houses, land and properties available for purchase.", "किन्न उपलब्ध पछिल्ला घर, जग्गा र सम्पत्ति हेर्नुहोस्।"), cards: defaultCardLayout() },
      section("locations", "Browse properties by location", "स्थानअनुसार सम्पत्ति", "/properties", "View all", "सबै हेर्नुहोस्", "Explore properties across Nepal's cities.", "नेपालका शहरहरूमा सम्पत्ति हेर्नुहोस्।"),
      section("why", "Why choose KhojSewa?", "KhojSewa किन रोज्ने?", "/", "", ""),
    ],
  };
}

function text(value: unknown, max = 240) {
  return String(value ?? "").replace(/[<>]/g, "").trim().slice(0, max);
}
function font(value: unknown, fallback: string) {
  return FONT_KEYS.has(String(value)) ? String(value) : fallback;
}
function oneOf<T extends string>(value: unknown, allowed: Set<T>, fallback: T) {
  return allowed.has(value as T) ? (value as T) : fallback;
}
export function safeHref(value: unknown, fallback = "/") {
  const raw = text(value, 200);
  if (raw.startsWith("/") && !raw.startsWith("//")) return raw;
  try {
    const url = new URL(raw);
    if (url.protocol === "https:") return url.toString();
  } catch { /* ignore */ }
  return fallback;
}
function safeImage(value: unknown) {
  const raw = text(value, 240);
  return /^\/(brand|uploads)\/[a-zA-Z0-9_./-]+$/.test(raw) ? raw : "";
}
function idOf(value: unknown, fallback: string) {
  const raw = String(value ?? "");
  return /^[a-zA-Z0-9_-]{2,40}$/.test(raw) ? raw : fallback;
}
function colorOrEmpty(value: unknown) {
  const raw = String(value ?? "").trim();
  if (!raw) return "";
  return cleanHex(raw, "");
}

function mergeNav(items: NavItem[]) {
  const system = defaultLayout().header.items;
  const known = new Map(system.map((item) => [item.id, item]));
  const ids = new Set(items.map((item) => item.id));
  const next = items.map((item) => (known.has(item.id) ? { ...item, system: true, href: known.get(item.id)!.href } : { ...item, system: false }));
  for (const item of system) if (!ids.has(item.id)) next.push({ ...item, visible: false });
  return next.slice(0, 16);
}

const POSITIONS = new Set(["center", "top", "bottom", "left", "right", "center top"]);

function heroImage(value: unknown) {
  const local = safeImage(value);
  if (local) return local;
  const raw = text(value, 240);
  try {
    const url = new URL(raw);
    if (url.protocol === "https:") return url.toString();
  } catch { /* ignore */ }
  return "";
}

function chip(id: string, icon: string, en: string, ne: string): HeroChip {
  return { id, icon, labelEn: en, labelNe: ne };
}

export function blankHeroSlide(index = 0): HeroSlide {
  return {
    id: `slide-${index}`,
    name: "New slide",
    visible: true,
    desktop: true,
    mobile: true,
    image: "/brand/kathmandu-future.jpg",
    mobileImage: "",
    imagePosition: "center",
    imagePositionMobile: "center",
    imageSize: "cover",
    overlay: "#07111f",
    overlayOpacity: 46,
    badgeEn: "",
    badgeNe: "",
    headingEn: "New slide",
    headingNe: "नयाँ स्लाइड",
    highlightEn: "",
    highlightNe: "",
    highlightColor: "#2ee9c8",
    subEn: "",
    subNe: "",
    align: "left",
    contentWidth: 720,
    headingSize: "3.75rem",
    headingWeight: "700",
    headingColor: "#ffffff",
    textColor: "#e7eef8",
    showSearch: false,
    searchButtonEn: "Search",
    searchButtonNe: "खोज्नुहोस्",
    showButton: true,
    buttonEn: "Explore",
    buttonNe: "हेर्नुहोस्",
    buttonHref: "/rent",
    buttonBg: "#14b8a6",
    buttonColor: "#04221c",
    buttonBorder: "",
    buttonIcon: "→",
    chips: [],
  };
}

export function defaultHeroSlider(): HeroSliderConfig {
  return {
    enabled: true,
    autoplay: true,
    interval: 7,
    height: 680,
    heightDesktop: 680,
    heightTablet: 600,
    heightMobile: 520,
    minHeightDesktop: 560,
    minHeightMobile: 440,
    slides: [
      {
        ...blankHeroSlide(0),
        id: "dream",
        name: "Find Your Dream Home",
        image: "/brand/hero-dream.jpg",
        overlayOpacity: 42,
        badgeEn: "Premium Properties",
        badgeNe: "प्रिमियम सम्पत्ति",
        headingEn: "Find Your\nDream Home",
        headingNe: "सपनाको\nघर भेट्नुहोस्",
        highlightEn: "Dream Home",
        highlightNe: "घर भेट्नुहोस्",
        highlightColor: "#2ee9c8",
        subEn: "Rent, Buy and Explore the Best Properties in Nepal with KhojSewa",
        subNe: "KhojSewa मार्फत नेपालभरि भाडा, खरिद र उत्तम सम्पत्ति खोज्नुहोस्",
        showSearch: true,
        showButton: false,
        searchButtonEn: "Search",
        searchButtonNe: "खोज्नुहोस्",
      },
      {
        ...blankHeroSlide(1),
        id: "modern",
        name: "Modern Living",
        image: "/brand/hero-modern.jpg",
        overlayOpacity: 38,
        headingEn: "Modern Living,\nBetter Tomorrow",
        headingNe: "आधुनिक बसाइ,\nउज्यालो भोलि",
        highlightEn: "Better Tomorrow",
        highlightNe: "उज्यालो भोलि",
        highlightColor: "#f5c451",
        subEn: "Premium Apartments & Flats for Rent and Sale",
        subNe: "भाडा र बिक्रीका लागि प्रिमियम फ्ल्याट",
        buttonEn: "Explore Properties",
        buttonNe: "सम्पत्ति हेर्नुहोस्",
        buttonHref: "/rent",
        buttonBg: "#f5c451",
        buttonColor: "#1c1403",
        chips: [
          chip("trusted", "✓", "Trusted Platform", "भरपर्दो प्लेटफर्म"),
          chip("verified", "✓", "Verified Listings", "जाँचिएका सूची"),
          chip("secure", "✓", "Secure & Reliable", "सुरक्षित र भरपर्दो"),
        ],
      },
      {
        ...blankHeroSlide(2),
        id: "invest",
        name: "Invest in Nepal",
        image: "/brand/hero-land.jpg",
        overlayOpacity: 40,
        badgeEn: "Land & Property",
        badgeNe: "जग्गा र सम्पत्ति",
        headingEn: "Invest in Nepal,\nBuild Your Future",
        headingNe: "नेपालमा लगानी,\nभविष्य बनाउनुहोस्",
        highlightEn: "Build Your Future",
        highlightNe: "भविष्य बनाउनुहोस्",
        highlightColor: "#3ddc97",
        subEn: "Plots, Land and Properties for Sale across Nepal",
        subNe: "नेपालभरि बिक्रीका लागि घडेरी, जग्गा र सम्पत्ति",
        buttonEn: "Browse Land",
        buttonNe: "जग्गा हेर्नुहोस्",
        buttonHref: "/buy?category=land-sale",
        buttonBg: "#123f34",
        buttonColor: "#d9fff1",
        buttonBorder: "#3ddc97",
        chips: [
          chip("prime", "⌖", "Prime Locations", "उत्तम स्थान"),
          chip("deals", "✓", "Transparent Deals", "पारदर्शी कारोबार"),
          chip("value", "★", "Great Value", "राम्रो मूल्य"),
        ],
      },
      {
        ...blankHeroSlide(3),
        id: "discover",
        name: "Local Businesses & Offers",
        image: "/brand/hero-boudha.jpg",
        overlayOpacity: 44,
        badgeEn: "Local Business & Offers",
        badgeNe: "स्थानीय व्यवसाय र अफर",
        headingEn: "Discover Local\nBusinesses & Offers",
        headingNe: "स्थानीय व्यवसाय\nर अफर चिन्नुहोस्",
        highlightEn: "Businesses & Offers",
        highlightNe: "अफर चिन्नुहोस्",
        highlightColor: "#d8b4fe",
        subEn: "Explore businesses, special offers and latest updates",
        subNe: "व्यवसाय, विशेष अफर र नयाँ अपडेट हेर्नुहोस्",
        buttonEn: "Explore Now",
        buttonNe: "अहिले हेर्नुहोस्",
        buttonHref: "/businesses",
        buttonBg: "#6d28d9",
        buttonColor: "#faf5ff",
        chips: [
          chip("local", "⌂", "Local Business", "स्थानीय व्यवसाय"),
          chip("offers", "✦", "Exclusive Offers", "विशेष अफर"),
          chip("updates", "↻", "Latest Updates", "नयाँ अपडेट"),
        ],
      },
    ],
  };
}

function sanitizeSlider(_value: LayoutConfig["header"]["slider"] | undefined, fallback: LayoutConfig["header"]["slider"]) {
  return {
    enabled: false,
    homeOnly: false,
    height: fallback.height,
    interval: fallback.interval,
    slides: [],
  };
}

function sanitizeHeroSlide(slide: Partial<HeroSlide> | undefined, index: number, fallback: HeroSlide): HeroSlide {
  const base = slide ? { ...fallback, ...slide } : fallback;
  const chips = Array.isArray(slide?.chips) ? slide.chips.slice(0, 4) : fallback.chips;
  return {
    id: idOf(base.id, `hero-${index}`),
    name: text(base.name, 80) || `Slide ${index + 1}`,
    visible: base.visible !== false,
    desktop: base.desktop !== false,
    mobile: base.mobile !== false,
    image: heroImage(base.image),
    mobileImage: heroImage(base.mobileImage),
    imagePosition: POSITIONS.has(String(base.imagePosition)) ? String(base.imagePosition) : "center",
    imagePositionMobile: POSITIONS.has(String(base.imagePositionMobile)) ? String(base.imagePositionMobile) : "center",
    imageSize: base.imageSize === "contain" ? "contain" : "cover",
    overlay: cleanHex(String(base.overlay || "#07111f"), "#07111f"),
    overlayOpacity: Math.min(80, Math.max(0, Number(base.overlayOpacity) || 42)),
    badgeEn: text(base.badgeEn, 80),
    badgeNe: text(base.badgeNe, 80),
    headingEn: text(base.headingEn, 160),
    headingNe: text(base.headingNe, 160),
    highlightEn: text(base.highlightEn, 80),
    highlightNe: text(base.highlightNe, 80),
    highlightColor: cleanHex(String(base.highlightColor || "#2ee9c8"), "#2ee9c8"),
    subEn: text(base.subEn, 240),
    subNe: text(base.subNe, 240),
    align: base.align === "center" ? "center" : "left",
    contentWidth: Math.min(960, Math.max(420, Number(base.contentWidth) || 720)),
    headingSize: oneOf(base.headingSize, SIZES, "3.75rem"),
    headingWeight: oneOf(base.headingWeight, WEIGHTS, "700"),
    headingColor: cleanHex(String(base.headingColor || "#ffffff"), "#ffffff"),
    textColor: cleanHex(String(base.textColor || "#e7eef8"), "#e7eef8"),
    showSearch: Boolean(base.showSearch),
    searchButtonEn: text(base.searchButtonEn, 40) || "Search",
    searchButtonNe: text(base.searchButtonNe, 40) || "खोज्नुहोस्",
    showButton: base.showButton !== false,
    buttonEn: text(base.buttonEn, 60),
    buttonNe: text(base.buttonNe, 60),
    buttonHref: safeHref(base.buttonHref, "/rent"),
    buttonBg: cleanHex(String(base.buttonBg || "#14b8a6"), "#14b8a6"),
    buttonColor: cleanHex(String(base.buttonColor || "#04221c"), "#04221c"),
    buttonBorder: base.buttonBorder ? cleanHex(String(base.buttonBorder), "") : "",
    buttonIcon: text(base.buttonIcon, 4) || "→",
    chips: chips.map((item, chipIndex) => ({
      id: idOf(item?.id, `chip-${index}-${chipIndex}`),
      icon: text(item?.icon, 4),
      labelEn: text(item?.labelEn, 40),
      labelNe: text(item?.labelNe, 40),
    })).filter((item) => item.labelEn || item.labelNe),
  };
}

function px(value: unknown, fallback: number, min: number, max: number) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function sanitizeHero(value: HeroSliderConfig | undefined, fallback: HeroSliderConfig): HeroSliderConfig {
  const source = value ?? fallback;
  const slides = Array.isArray(source.slides) ? source.slides.slice(0, 12) : fallback.slides;
  const desktop = px(source.heightDesktop ?? source.height, fallback.heightDesktop, 460, 860);
  return {
    enabled: source.enabled !== false,
    autoplay: source.autoplay !== false,
    interval: Math.min(20, Math.max(3, Number(source.interval) || fallback.interval)),
    height: desktop,
    heightDesktop: desktop,
    heightTablet: px(source.heightTablet, fallback.heightTablet, 420, 860),
    heightMobile: px(source.heightMobile, fallback.heightMobile, 360, 760),
    minHeightDesktop: px(source.minHeightDesktop, fallback.minHeightDesktop, 420, 860),
    minHeightMobile: px(source.minHeightMobile, fallback.minHeightMobile, 320, 700),
    slides: slides.map((slide, index) => sanitizeHeroSlide(slide, index, fallback.slides[index] || blankHeroSlide(index))),
  };
}

export function sanitizeLayout(input: unknown): LayoutConfig {
  const base = defaultLayout();
  const source = input && typeof input === "object" ? input as Partial<LayoutConfig> : {};
  const type = source.type ?? base.type;
  const mobile = type.mobile ?? base.type.mobile;
  const sectionTitle = oneOf(type.sectionTitle, SECTION_TITLES, SECTION_TITLES.has(String(type.subSize)) ? String(type.subSize) : base.type.sectionTitle);
  base.type = {
    primary: font(type.primary, base.type.primary),
    secondary: font(type.secondary, base.type.secondary),
    headingEn: font(type.headingEn, base.type.headingEn),
    headingNe: font(type.headingNe, base.type.headingNe),
    body: font(type.body, base.type.body),
    headingSize: oneOf(type.headingSize, SIZES, base.type.headingSize),
    subSize: sectionTitle,
    bodySize: oneOf(type.bodySize, BODY_SIZES, base.type.bodySize),
    headingWeight: oneOf(type.headingWeight, WEIGHTS, base.type.headingWeight),
    bodyWeight: oneOf(type.bodyWeight, WEIGHTS, base.type.bodyWeight),
    lineHeight: oneOf(type.lineHeight, LINES, base.type.lineHeight),
    letterSpacing: oneOf(type.letterSpacing, TRACKING, base.type.letterSpacing),
    headingColor: colorOrEmpty(type.headingColor),
    bodyColor: colorOrEmpty(type.bodyColor),
    sectionTitle,
    sectionSub: oneOf(type.sectionSub, SECTION_SUBS, base.type.sectionSub),
    cardTitle: oneOf(type.cardTitle, CARD_TITLES, base.type.cardTitle),
    cardPrice: oneOf(type.cardPrice, CARD_PRICES, base.type.cardPrice),
    buttonSize: oneOf(type.buttonSize, BUTTON_SIZES, base.type.buttonSize),
    mobile: {
      headingSize: oneOf(mobile.headingSize, SIZES, base.type.mobile.headingSize),
      sectionTitle: oneOf(mobile.sectionTitle, SECTION_TITLES, base.type.mobile.sectionTitle),
      sectionSub: oneOf(mobile.sectionSub, SECTION_SUBS, base.type.mobile.sectionSub),
      cardTitle: oneOf(mobile.cardTitle, CARD_TITLES, base.type.mobile.cardTitle),
      cardPrice: oneOf(mobile.cardPrice, CARD_PRICES, base.type.mobile.cardPrice),
      bodySize: oneOf(mobile.bodySize, BODY_SIZES, base.type.mobile.bodySize),
      buttonSize: oneOf(mobile.buttonSize, BUTTON_SIZES, base.type.mobile.buttonSize),
      lineHeight: oneOf(mobile.lineHeight, LINES, base.type.mobile.lineHeight),
      letterSpacing: oneOf(mobile.letterSpacing, TRACKING, base.type.mobile.letterSpacing),
    },
  };
  const header = source.header ?? base.header;
  const items = Array.isArray(header.items) ? header.items.slice(0, 16) : base.header.items;
  base.header = {
    background: header.background ? cleanHex(String(header.background), "") : "",
    transparent: Boolean(header.transparent),
    opacity: Math.min(100, Math.max(0, Number(header.opacity) || 72)),
    height: Math.min(120, Math.max(52, Number(header.height) || 68)),
    sticky: header.sticky !== false,
    logoSize: Math.min(72, Math.max(24, Number(header.logoSize) || 36)),
    logo: safeImage(header.logo),
    showName: header.showName !== false,
    buttonStyle: header.buttonStyle === "outline" ? "outline" : "solid",
    mobileStyle: header.mobileStyle === "sheet" ? "sheet" : "menu",
    slider: sanitizeSlider(header.slider, base.header.slider),
    showContact: header.showContact !== false,
    contactPhone: text(header.contactPhone, 40),
    contactEmail: text(header.contactEmail, 80),
    contactPlace: header.contactPlace == null ? base.header.contactPlace : text(header.contactPlace, 80),
    showCta: header.showCta !== false,
    ctaEn: text(header.ctaEn, 40) || base.header.ctaEn,
    ctaNe: text(header.ctaNe, 40) || base.header.ctaNe,
    ctaHref: safeHref(header.ctaHref, base.header.ctaHref),
    items: mergeNav(items.map((item, index) => ({
      id: idOf(item?.id, `nav-${index}`),
      href: safeHref(item?.href, "/"),
      labelEn: text(item?.labelEn, 60) || "Link",
      labelNe: text(item?.labelNe, 60) || "लिंक",
      visible: item?.visible !== false,
      system: Boolean(item?.system),
    }))),
  };
  const footer = source.footer ?? base.footer;
  const columns = Array.isArray(footer.columns) ? footer.columns.slice(0, 6) : base.footer.columns;
  base.footer = {
    showLogo: footer.showLogo !== false,
    logo: safeImage(footer.logo),
    headingEn: text(footer.headingEn, 80) || base.footer.headingEn,
    headingNe: text(footer.headingNe, 80) || base.footer.headingNe,
    descriptionEn: text(footer.descriptionEn, 400),
    descriptionNe: text(footer.descriptionNe, 400),
    copyright: text(footer.copyright, 120) || base.footer.copyright,
    phone: text(footer.phone, 40),
    email: text(footer.email, 80),
    address: text(footer.address, 160),
    facebook: footer.facebook ? safeHref(footer.facebook, "") : "",
    instagram: footer.instagram ? safeHref(footer.instagram, "") : "",
    youtube: footer.youtube ? safeHref(footer.youtube, "") : "",
    background: colorOrEmpty(footer.background),
    text: colorOrEmpty(footer.text),
    muted: colorOrEmpty(footer.muted),
    columns: columns.map((column, index) => ({
      id: idOf(column?.id, `col-${index}`),
      titleEn: text(column?.titleEn, 60) || "Column",
      titleNe: text(column?.titleNe, 60) || "स्तम्भ",
      kind: column?.kind === "categories" ? "categories" : "links",
      links: (Array.isArray(column?.links) ? column.links : []).slice(0, 8).map((link, linkIndex) => ({
        id: idOf(link?.id, `link-${index}-${linkIndex}`),
        href: safeHref(link?.href, "/"),
        labelEn: text(link?.labelEn, 60) || "Link",
        labelNe: text(link?.labelNe, 60) || "लिंक",
      })),
    })),
  };
  base.heroSlider = sanitizeHero(source.heroSlider, base.heroSlider);
  const defaults = base.sections;
  const sections = (Array.isArray(source.sections) ? source.sections : defaults).slice(0, 24);
  base.sections = placeSections(sections.map((item, index) => {
    const type = SECTION_TYPES.includes(item?.type) ? item.type : "custom";
    return {
      id: idOf(item?.id, `section-${index}`),
      type,
      visible: item?.visible !== false,
      desktop: item?.desktop !== false,
      mobile: item?.mobile !== false,
      headingEn: text(item?.headingEn, 160),
      headingNe: text(item?.headingNe, 160),
      subEn: text(item?.subEn, 240),
      subNe: text(item?.subNe, 240),
      buttonEn: text(item?.buttonEn, 60),
      buttonNe: text(item?.buttonNe, 60),
      href: safeHref(item?.href, "/"),
      bg: colorOrEmpty(item?.bg),
      image: safeImage(item?.image),
      descriptionEn: text(item?.descriptionEn, 800),
      descriptionNe: text(item?.descriptionNe, 800),
      spacing: item?.spacing === "compact" || item?.spacing === "loose" ? item.spacing : "normal",
      width: item?.width === "full" ? "full" : "contained",
      tileStyle: TILE_STYLES.includes(item?.tileStyle) ? item.tileStyle : "photo",
      cards: PROPERTY_CARD_TYPES.has(type) ? sanitizeCards(item?.cards) : undefined,
    };
  }), defaults);
  return base;
}

function adopt(section: HomeSection, fresh: HomeSection): HomeSection {
  return { ...fresh, id: section.id, visible: section.visible, desktop: section.desktop, mobile: section.mobile };
}

function placeSections(current: HomeSection[], defaults: HomeSection[]) {
  const legacy = current.some((section) =>
    (section.type === "rent" && section.headingEn === "Rent properties")
    || (section.type === "sale" && section.headingEn === "Properties for sale"),
  );
  const next = current.map((section) => {
    const fresh = defaults.find((item) => item.type === section.type);
    if (!fresh) return section;
    if (section.type === "categories" && section.headingEn === "Browse by category") return adopt(section, fresh);
    if (section.type === "rent" && section.headingEn === "Rent properties") return adopt(section, fresh);
    if (section.type === "sale" && section.headingEn === "Properties for sale") return adopt(section, fresh);
    return section;
  });
  const order = ["hero", "categories", "rent", "sale", "locations", "why"];
  for (const type of order) {
    if (next.some((section) => section.type === type)) continue;
    const fresh = defaults.find((item) => item.type === type);
    if (!fresh) continue;
    let at = next.length;
    for (let index = order.indexOf(type) + 1; index < order.length; index += 1) {
      const found = next.findIndex((section) => section.type === order[index]);
      if (found >= 0) {
        at = found;
        break;
      }
    }
    next.splice(at, 0, fresh);
  }
  if (!legacy) return next;
  const used = new Set<HomeSection>();
  const pinned = order.flatMap((type) => {
    const found = next.find((section) => section.type === type && !used.has(section));
    if (!found) return [];
    used.add(found);
    return [found];
  });
  return [...pinned, ...next.filter((section) => !used.has(section))];
}

export function parseLayout(raw: string | null | undefined) {
  if (!raw) return defaultLayout();
  try {
    return sanitizeLayout(JSON.parse(raw));
  } catch {
    return defaultLayout();
  }
}

function sanitizeCards(value: Partial<CardLayout> | undefined): CardLayout {
  const base = defaultCardLayout();
  const source = value ?? {};
  const fields = Array.isArray(source.fields) ? source.fields.filter((field): field is CardField => CARD_FIELDS.includes(field as CardField)) : base.fields;
  const columns = (picked: unknown, allowed: number[], fallback: number) => allowed.includes(Number(picked)) ? Number(picked) : fallback;
  const mobileLayout = source.mobileLayout === "one" || source.mobileLayout === "two" ? source.mobileLayout : "two";
  return {
    columnsDesktop: columns(source.columnsDesktop, [1, 2, 3, 4, 5, 6], base.columnsDesktop),
    columnsTablet: columns(source.columnsTablet, [1, 2, 3, 4], base.columnsTablet),
    columnsMobile: mobileLayout === "one" ? 1 : 2,
    mobileLayout,
    style: source.style === "solid" || source.style === "outline" ? source.style : "glass",
    background: colorOrEmpty(source.background),
    border: colorOrEmpty(source.border),
    radius: ["0.75rem", "1.15rem", "1.5rem"].includes(String(source.radius)) ? String(source.radius) : base.radius,
    shadow: source.shadow === "none" || source.shadow === "strong" ? source.shadow : "soft",
    gap: ["0.75rem", "1rem", "1.25rem", "1.5rem"].includes(String(source.gap)) ? String(source.gap) : base.gap,
    padding: ["0.75rem", "1rem", "1.25rem"].includes(String(source.padding)) ? String(source.padding) : base.padding,
    imageRatio: source.imageRatio === "4/3" || source.imageRatio === "1/1" || source.imageRatio === "3/2" ? source.imageRatio : "16/10",
    imageRadius: ["0", "0.75rem", "1.15rem"].includes(String(source.imageRadius)) ? String(source.imageRadius) : "0",
    imageMode: source.imageMode === "blur" || source.imageMode === "cover" || source.imageMode === "contain" || source.imageMode === "center" ? source.imageMode : "smart",
    imageHeightDesktop: Math.min(480, Math.max(0, Number(source.imageHeightDesktop) || 0)),
    imageHeightMobile: Math.min(360, Math.max(0, Number(source.imageHeightMobile) || 0)),
    imageBlur: Math.min(40, Math.max(0, Number.isFinite(Number(source.imageBlur)) ? Number(source.imageBlur) : base.imageBlur)),
    imageDim: Math.min(70, Math.max(0, Number.isFinite(Number(source.imageDim)) ? Number(source.imageDim) : base.imageDim)),
    imageFit: source.imageFit === "cover" ? "cover" : "contain",
    imagePosition: ["center", "top", "bottom", "left", "right", "center top"].includes(String(source.imagePosition)) ? String(source.imagePosition) : "center",
    fields: fields.length ? fields : base.fields,
    priceSize: oneOf(source.priceSize, CARD_PRICES, "") || "",
    priceColor: colorOrEmpty(source.priceColor),
    showRentPeriod: source.showRentPeriod !== false,
    buttonLabelEn: text(source.buttonLabelEn, 40),
    buttonLabelNe: text(source.buttonLabelNe, 40),
    buttonColor: colorOrEmpty(source.buttonColor),
    buttonStyle: source.buttonStyle === "solid" || source.buttonStyle === "outline" ? source.buttonStyle : "text",
    showButton: source.showButton !== false,
  };
}

export function layoutCss(layout: LayoutConfig) {
  const type = layout.type;
  const mobile = type.mobile;
  const heading = type.headingColor ? `color:${type.headingColor};` : "";
  const body = type.bodyColor ? `color:${type.bodyColor};` : "";
  const stack = (key: string) => `${FAMILY[key] || FAMILY["noto-sans"]}, var(--font-sans), "Noto Sans Devanagari", sans-serif`;
  return `html[lang="en"]{--ks-heading:${stack(type.headingEn)}}html[lang="ne"]{--ks-heading:${stack(type.headingNe)}}:root{--ks-primary:${stack(type.primary)};--ks-secondary:${stack(type.secondary)};--ks-body:${stack(type.body)};--ks-h1:${type.headingSize};--ks-h2:${type.sectionTitle};--ks-section-title:${type.sectionTitle};--ks-section-sub:${type.sectionSub};--ks-body-size:${type.bodySize};--ks-card-title:${type.cardTitle};--ks-card-price:${type.cardPrice};--ks-button:${type.buttonSize};--ks-weight:${type.headingWeight};--ks-body-weight:${type.bodyWeight};--ks-leading:${type.lineHeight};--ks-tracking:${type.letterSpacing};}body{font-family:var(--ks-body);font-size:var(--ks-body-size);font-weight:var(--ks-body-weight);line-height:var(--ks-leading);${body}}h1,h2,h3,.ks-display,.ks-title{font-family:var(--ks-heading);font-weight:var(--ks-weight);letter-spacing:var(--ks-tracking);${heading}}header,nav,footer{font-family:var(--ks-primary)}.ks-display{font-size:clamp(2.15rem, 5vw, var(--ks-h1));line-height:1.08}.ks-title{font-size:var(--ks-section-title);line-height:1.2}.ks-sub{font-size:var(--ks-section-sub);line-height:1.55}.ks-card-title{font-size:var(--ks-card-title);line-height:1.3}.ks-card-price{font-size:var(--ks-card-price)}@media (max-width:767px){:root{--ks-h1:${mobile.headingSize};--ks-h2:${mobile.sectionTitle};--ks-section-title:${mobile.sectionTitle};--ks-section-sub:${mobile.sectionSub};--ks-body-size:${mobile.bodySize};--ks-card-title:${mobile.cardTitle};--ks-card-price:${mobile.cardPrice};--ks-button:${mobile.buttonSize};--ks-leading:${mobile.lineHeight};--ks-tracking:${mobile.letterSpacing};}.ks-display{font-size:clamp(1.7rem, 8vw, var(--ks-h1))}}`;
}

export function referencedImages(layout: LayoutConfig) {
  const found = new Set<string>();
  if (layout.header.logo) found.add(layout.header.logo);
  if (layout.footer.logo) found.add(layout.footer.logo);
  for (const slide of layout.header.slider.slides) if (slide.image) found.add(slide.image);
  for (const slide of layout.heroSlider.slides) {
    if (slide.image.startsWith("/")) found.add(slide.image);
    if (slide.mobileImage.startsWith("/")) found.add(slide.mobileImage);
  }
  for (const section of layout.sections) if (section.image) found.add(section.image);
  return found;
}
