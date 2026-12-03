"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { WebsiteBuilder } from "@/components/website-builder";
import { HeroSliderEditor } from "@/components/hero-slider-editor";
import { CardLayoutEditor } from "@/components/card-layout-editor";
import { defaultCardLayout, defaultLayout, FONTS, TILE_STYLES, type FooterColumn, type FooterLink, type HistoryEntry, type HomeSection, type LayoutConfig, type NavItem, type SectionType, type TileStyle, type TypeMobile } from "@/lib/builder-config";
import type { CardProperty } from "@/lib/types";
import { ImageSizeHint } from "@/components/field-hints";
import { useI18n } from "@/components/providers";

type MediaItem = { url: string; category: string; description: string; used: boolean };
type ModuleId = "theme" | "home" | "type" | "header" | "footer" | "sections" | "media" | "publish";

const MODULES: [ModuleId, string, string][] = [
  ["theme", "Theme & hero", "थिम र हीरो"],
  ["home", "Homepage", "गृहपृष्ठ"],
  ["type", "Typography", "टाइपोग्राफी"],
  ["header", "Header", "हेडर"],
  ["footer", "Footer", "फुटर"],
  ["sections", "Sections", "खण्डहरू"],
  ["media", "Media", "मिडिया"],
  ["publish", "Publish", "प्रकाशन"],
];

const SECTION_GROUPS: { en: string; ne: string; items: [SectionType, string, string][] }[] = [
  { en: "Homepage", ne: "गृहपृष्ठ", items: [
    ["hero", "Hero slider", "हिरो स्लाइडर"],
    ["categories", "Property categories", "सम्पत्तिको श्रेणी"],
    ["locations", "Browse by location", "स्थानअनुसार"],
    ["why", "Why KhojSewa", "KhojSewa किन"],
  ] },
  { en: "Properties", ne: "सम्पत्ति", items: [
    ["rent", "Newly listed for rent", "भाडाका नयाँ सम्पत्ति"],
    ["sale", "Newly listed for sale", "बिक्रीका नयाँ सम्पत्ति"],
    ["featured", "Featured properties", "विशेष सम्पत्ति"],
    ["latest", "Recently added", "भर्खरै थपिएका"],
    ["sponsoredProperties", "Sponsored properties", "प्रायोजित सम्पत्ति"],
  ] },
  { en: "Business and offers", ne: "व्यवसाय र अफर", items: [
    ["businesses", "Businesses", "व्यवसाय"],
    ["offers", "Offers", "अफर"],
    ["openings", "New openings", "नयाँ व्यवसाय सुरु"],
    ["relocated", "Recently relocated", "भर्खरै स्थानान्तरण"],
    ["sponsoredBusinesses", "Sponsored businesses", "प्रायोजित व्यवसाय"],
  ] },
  { en: "Platform", ne: "प्लेटफर्म", items: [
    ["promote", "Promote a business", "व्यवसाय प्रवर्द्धन"],
    ["video", "Request a video", "भिडियो अनुरोध"],
    ["custom", "Custom", "आफ्नै"],
  ] },
];
const PROPERTY_CARD_TYPES = new Set<SectionType>(["rent", "sale", "featured", "latest", "sponsoredProperties"]);
const SECTION_PRESETS: Partial<Record<SectionType, Pick<HomeSection, "headingEn" | "headingNe" | "subEn" | "subNe" | "buttonEn" | "buttonNe" | "href">>> = {
  featured: { headingEn: "Featured properties", headingNe: "विशेष सम्पत्ति", subEn: "", subNe: "", buttonEn: "View all", buttonNe: "सबै हेर्नुहोस्", href: "/properties" },
  latest: { headingEn: "Recently added", headingNe: "भर्खरै थपिएका", subEn: "", subNe: "", buttonEn: "View all", buttonNe: "सबै हेर्नुहोस्", href: "/properties" },
  businesses: { headingEn: "Discover local businesses", headingNe: "स्थानीय व्यवसाय चिन्नुहोस्", subEn: "", subNe: "", buttonEn: "View all", buttonNe: "सबै हेर्नुहोस्", href: "/businesses" },
  offers: { headingEn: "Latest offers and promotions", headingNe: "नयाँ अफर र प्रवर्द्धन", subEn: "", subNe: "", buttonEn: "View all", buttonNe: "सबै हेर्नुहोस्", href: "/offers" },
  openings: { headingEn: "New business openings", headingNe: "नयाँ व्यवसाय सुरु", subEn: "", subNe: "", buttonEn: "View all", buttonNe: "सबै हेर्नुहोस्", href: "/offers?type=NEW_OPENING" },
  relocated: { headingEn: "Recently relocated", headingNe: "भर्खरै स्थानान्तरण", subEn: "", subNe: "", buttonEn: "View all", buttonNe: "सबै हेर्नुहोस्", href: "/offers?type=RELOCATION" },
  sponsoredProperties: { headingEn: "Sponsored properties", headingNe: "प्रायोजित सम्पत्ति", subEn: "", subNe: "", buttonEn: "View all", buttonNe: "सबै हेर्नुहोस्", href: "/properties" },
  sponsoredBusinesses: { headingEn: "Sponsored businesses", headingNe: "प्रायोजित व्यवसाय", subEn: "", subNe: "", buttonEn: "View all", buttonNe: "सबै हेर्नुहोस्", href: "/businesses" },
  promote: { headingEn: "Promote your business", headingNe: "आफ्नो व्यवसाय प्रवर्द्धन गर्नुहोस्", subEn: "", subNe: "", buttonEn: "Promote", buttonNe: "प्रवर्द्धन", href: "/promote-business" },
  video: { headingEn: "Request a promotional video", headingNe: "प्रवर्द्धनात्मक भिडियो माग्नुहोस्", subEn: "", subNe: "", buttonEn: "Request a video", buttonNe: "भिडियो माग्नुहोस्", href: "/request-video" },
  custom: { headingEn: "Custom section", headingNe: "आफ्नै खण्ड", subEn: "", subNe: "", buttonEn: "", buttonNe: "", href: "/" },
};

function uid(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}`.slice(0, 40);
}

function blankSection(type: SectionType = "custom"): HomeSection {
  const found = defaultLayout().sections.find((section) => section.type === type);
  const preset = found || SECTION_PRESETS[type];
  return {
    id: uid("sec"),
    type,
    visible: true,
    desktop: true,
    mobile: true,
    headingEn: preset?.headingEn || type,
    headingNe: preset?.headingNe || type,
    subEn: preset?.subEn || "",
    subNe: preset?.subNe || "",
    buttonEn: preset?.buttonEn || "",
    buttonNe: preset?.buttonNe || "",
    href: preset?.href || "/",
    bg: "",
    image: "",
    descriptionEn: "",
    descriptionNe: "",
    spacing: "normal",
    width: "contained",
    tileStyle: found?.tileStyle || "photo",
    cards: PROPERTY_CARD_TYPES.has(type) ? defaultCardLayout() : undefined,
  };
}

function TileStylePicker({ value, onChange, label }: { value: TileStyle; onChange: (value: TileStyle) => void; label: (en: string, np: string) => string }) {
  const copy: Record<TileStyle, [string, string]> = {
    photo: ["Photo cards", "फोटो कार्ड"],
    name: ["Name only", "नाम मात्र"],
    tile: ["Color tiles", "रङ टाइल"],
    row: ["Photo rows", "फोटो पङ्क्ति"],
  };
  return (
    <div className="grid gap-2">
      <p className="text-sm font-medium">{label("Section design", "खण्डको डिजाइन")}</p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {TILE_STYLES.map((style) => (
          <button key={style} type="button" onClick={() => onChange(style)} className={`grid gap-2 rounded-2xl border p-2 text-left ${value === style ? "border-brand" : "border-line"}`}>
            <StyleSketch style={style} />
            <span className="text-xs font-medium">{label(copy[style][0], copy[style][1])}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function StyleSketch({ style }: { style: TileStyle }) {
  if (style === "name") return <span className="flex h-16 items-center gap-1"><span className="rounded-full border border-line px-2 py-1 text-[10px]">A</span><span className="rounded-full border border-line px-2 py-1 text-[10px]">B</span></span>;
  if (style === "tile") return <span className="grid h-16 grid-cols-2 gap-1"><span className="rounded-lg bg-[#0f766e]" /><span className="rounded-lg bg-[#1d4ed8]" /></span>;
  if (style === "row") return <span className="grid h-16 content-center gap-1"><span className="flex items-center gap-1 rounded-lg border border-line px-1 py-1"><span className="h-5 w-5 rounded bg-[#0f766e]" /><span className="h-1.5 flex-1 rounded bg-chip" /></span><span className="flex items-center gap-1 rounded-lg border border-line px-1 py-1"><span className="h-5 w-5 rounded bg-[#1d4ed8]" /><span className="h-1.5 flex-1 rounded bg-chip" /></span></span>;
  return <span className="grid h-16 grid-cols-2 gap-1"><span className="rounded-lg bg-gradient-to-t from-[#07111f] to-[#14b8a6]" /><span className="rounded-lg bg-gradient-to-t from-[#07111f] to-[#38bdf8]" /></span>;
}

export function BuilderShell({
  initial,
  media,
  published,
  draft,
  history,
  hasPrevious,
  favicon,
  samples = { rent: [], sale: [] },
}: {
  initial: Record<string, string>;
  media: MediaItem[];
  published: LayoutConfig;
  draft: LayoutConfig | null;
  history: HistoryEntry[];
  hasPrevious: boolean;
  heroImage: string;
  favicon: string;
  samples?: { rent: CardProperty[]; sale: CardProperty[] };
}) {
  const { locale } = useI18n();
  const router = useRouter();
  const ne = locale !== "en";
  const label = (en: string, np: string) => (ne ? np : en);
  const [module, setModule] = useState<ModuleId>("type");
  const [layout, setLayout] = useState<LayoutConfig>(draft || published);
  const [baseline, setBaseline] = useState(JSON.stringify(draft || published));
  const [log, setLog] = useState(history);
  const [previous, setPrevious] = useState(hasPrevious);
  const [library, setLibrary] = useState(media);
  const [icon, setIcon] = useState(favicon);
  const [device, setDevice] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const [sectionId, setSectionId] = useState(layout.sections[0]?.id || "");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [picked, setPicked] = useState("");
  const dirty = JSON.stringify(layout) !== baseline;
  const text = (en: string, np: string) => (ne ? np || en : en || np);

  function patch(next: LayoutConfig) {
    setLayout(next);
    setMessage("");
  }

  async function send(method: string, url: string, body?: unknown) {
    setPending(true);
    const response = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
    const payload = await response.json().catch(() => ({}));
    setPending(false);
    if (!response.ok) throw new Error(payload.error || "Request failed");
    return payload;
  }

  async function saveDraft() {
    try {
      const payload = await send("PUT", "/api/admin/builder/layout", { layout });
      setBaseline(JSON.stringify(payload.layout || layout));
      if (payload.layout) setLayout(payload.layout);
      setMessage(label("Draft saved. The public site is unchanged.", "ड्राफ्ट सुरक्षित भयो। सार्वजनिक साइट उस्तै छ।"));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Save failed");
    }
  }

  async function preview() {
    await saveDraft();
    window.open("/builder-preview", "_blank", "noopener");
  }

  async function publish() {
    if (!window.confirm(label("Publish these changes on the public website?", "यी परिवर्तन सार्वजनिक वेबसाइटमा प्रकाशित गर्ने?"))) return;
    try {
      const payload = await send("POST", "/api/admin/builder/layout", { action: "publish", layout });
      const next = payload.layout || layout;
      setLayout(next);
      setBaseline(JSON.stringify(next));
      setPrevious(true);
      if (payload.state?.history) setLog(payload.state.history);
      setMessage(label("Published.", "प्रकाशित भयो।"));
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Publish failed");
    }
  }

  async function cancel() {
    if (dirty && !window.confirm(label("Discard unpublished edits?", "अप्रकाशित सम्पादन हटाउने?"))) return;
    try {
      const payload = await send("POST", "/api/admin/builder/layout", { action: "cancel" });
      const next = payload.state?.published || published;
      setLayout(next);
      setBaseline(JSON.stringify(next));
      setMessage(label("Reverted to the published layout.", "प्रकाशित लेआउटमा फर्कियो।"));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Cancel failed");
    }
  }

  async function restore() {
    if (!window.confirm(label("Restore the previous published version?", "अघिल्लो प्रकाशित संस्करण फर्काउने?"))) return;
    try {
      const payload = await send("POST", "/api/admin/builder/layout", { action: "restore" });
      const next = payload.layout || layout;
      setLayout(next);
      setBaseline(JSON.stringify(next));
      if (payload.state?.history) setLog(payload.state.history);
      setMessage(label("Previous published version is live again.", "अघिल्लो प्रकाशित संस्करण फेरि लाइभ छ।"));
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Restore failed");
    }
  }

  const filteredMedia = library.filter((item) => (category === "all" || item.category === category) && (`${item.url} ${item.description}`.toLowerCase().includes(query.toLowerCase())));

  function remember(url: string) {
    setLibrary((current) => current.some((item) => item.url === url) ? current : [{ url, category: "general", description: "", used: false }, ...current]);
  }

  return (
    <div className="min-w-0">
      <nav className="mb-4 flex gap-1 overflow-x-auto">
        {MODULES.map(([id, en, np]) => (
          <button key={id} type="button" onClick={() => setModule(id)} className={`shrink-0 rounded-full px-3 py-1.5 text-sm ${module === id ? "bg-chip font-medium" : "text-muted"}`}>
            {label(en, np)}
          </button>
        ))}
      </nav>
      <div className="grid min-w-0 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_480px]">
      <div className="min-w-0">
        <div className={module === "theme" ? "" : "hidden"}>
          <WebsiteBuilder initial={initial} media={library.map((item) => item.url)} />
        </div>
        {module === "home" && <HeroSliderEditor layout={layout} library={library} onUploaded={remember} onChange={patch} label={label} />}
        {module === "type" && <TypeEditor layout={layout} onChange={patch} label={label} />}
        {module === "header" && <HeaderEditor layout={layout} library={library} favicon={icon} onFavicon={setIcon} onUploaded={remember} onChange={patch} label={label} />}
        {module === "footer" && <FooterEditor layout={layout} library={library} onUploaded={remember} onChange={patch} label={label} />}
        {module === "sections" && <SectionEditor layout={layout} sectionId={sectionId} setSectionId={setSectionId} library={library} onUploaded={remember} onChange={patch} label={label} text={text} samples={samples} locale={locale} />}
        {module === "media" && (
          <MediaEditor
            items={filteredMedia}
            query={query}
            setQuery={setQuery}
            category={category}
            setCategory={setCategory}
            picked={picked}
            setPicked={setPicked}
            onLibrary={setLibrary}
            label={label}
          />
        )}
        {module === "publish" && <PublishPanel log={log} previous={previous} dirty={dirty} label={label} onRestore={restore} />}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button type="button" disabled={pending} onClick={saveDraft} className="rounded-full border border-line px-4 py-2 text-sm">{label("Save draft", "ड्राफ्ट सुरक्षित")}</button>
          <button type="button" disabled={pending} onClick={preview} className="rounded-full border border-line px-4 py-2 text-sm">{label("Preview changes", "परिवर्तन हेर्नुहोस्")}</button>
          <button type="button" disabled={pending} onClick={publish} className="rounded-full bg-brand px-4 py-2 text-sm text-on-brand">{label("Publish", "प्रकाशित गर्नुहोस्")}</button>
          <button type="button" disabled={pending} onClick={cancel} className="rounded-full px-4 py-2 text-sm text-muted">{label("Cancel changes", "रद्द गर्नुहोस्")}</button>
          {message && <p className="text-sm text-muted">{message}</p>}
        </div>
      </div>
      <Preview layout={layout} device={device} setDevice={setDevice} />
      </div>
    </div>
  );
}

function Field({ title, children }: { title: string; children: ReactNode }) {
  return <label className="grid gap-1 text-sm"><span className="text-muted">{title}</span>{children}</label>;
}

const input = "rounded-xl border border-line bg-surface px-3 py-2";

function TypeEditor({ layout, onChange, label }: { layout: LayoutConfig; onChange: (next: LayoutConfig) => void; label: (en: string, np: string) => string }) {
  const type = layout.type;
  const mobile = type.mobile;
  function set<K extends keyof LayoutConfig["type"]>(key: K, value: LayoutConfig["type"][K]) {
    const next = { ...type, [key]: value };
    if (key === "sectionTitle") next.subSize = String(value);
    onChange({ ...layout, type: next });
  }
  function setMobile<K extends keyof TypeMobile>(key: K, value: TypeMobile[K]) {
    onChange({ ...layout, type: { ...type, mobile: { ...mobile, [key]: value } } });
  }
  const font = (key: "primary" | "secondary" | "headingEn" | "headingNe" | "body", title: string) => (
    <Field title={title}>
      <select className={input} value={type[key]} onChange={(event) => set(key, event.target.value)}>
        {FONTS.map(([value, name]) => <option key={value} value={value}>{name}</option>)}
      </select>
    </Field>
  );
  const choice = (value: string, options: string[], change: (next: string) => void) => (
    <select className={input} value={value} onChange={(event) => change(event.target.value)}>{options.map((size) => <option key={size}>{size}</option>)}</select>
  );
  return (
    <section className="ks-card grid gap-4 p-5">
      <div>
        <h2 className="ks-title font-semibold">{label("Typography", "टाइपोग्राफी")}</h2>
        <p className="ks-sub mt-1 text-muted">{label("Outfit for Latin headings, Noto Sans Devanagari for Nepali and body text. Draft stays private until you publish.", "ल्याटिन शीर्षकमा Outfit, नेपाली र बडीमा Noto Sans। प्रकाशित नगरेसम्म ड्राफ्ट निजी रहन्छ।")}</p>
      </div>
      <div className="grid gap-3 md:grid-cols-3">
        {font("primary", label("Primary font", "प्राथमिक फन्ट"))}
        {font("secondary", label("Secondary font", "दोस्रो फन्ट"))}
        {font("headingEn", label("Heading font", "शीर्षक फन्ट"))}
        {font("headingNe", label("Nepali heading font", "नेपाली शीर्षक फन्ट"))}
        {font("body", label("Body font", "बडी फन्ट"))}
      </div>
      <div className="grid gap-3 md:grid-cols-3">
        <Field title={label("Heading weight", "शीर्षक मोटाई")}>{choice(type.headingWeight, ["400", "500", "600", "700"], (value) => set("headingWeight", value))}</Field>
        <Field title={label("Body weight", "बडी मोटाई")}>{choice(type.bodyWeight, ["400", "500", "600", "700"], (value) => set("bodyWeight", value))}</Field>
        <Field title={label("Section title size", "खण्ड शीर्षक आकार")}>{choice(type.sectionTitle, ["1.25rem", "1.5rem", "1.65rem", "1.85rem", "2rem"], (value) => set("sectionTitle", value))}</Field>
        <Field title={label("Section subtitle size", "खण्ड उपशीर्षक आकार")}>{choice(type.sectionSub, ["0.875rem", "0.95rem", "1rem", "1.125rem"], (value) => set("sectionSub", value))}</Field>
        <Field title={label("Property card title size", "कार्ड शीर्षक आकार")}>{choice(type.cardTitle, ["0.95rem", "1.0625rem", "1.125rem", "1.25rem"], (value) => set("cardTitle", value))}</Field>
        <Field title={label("Property card price size", "कार्ड मूल्य आकार")}>{choice(type.cardPrice, ["1rem", "1.125rem", "1.2rem", "1.35rem"], (value) => set("cardPrice", value))}</Field>
        <Field title={label("Body text size", "बडी आकार")}>{choice(type.bodySize, ["0.875rem", "0.95rem", "1rem", "1.05rem", "1.125rem"], (value) => set("bodySize", value))}</Field>
        <Field title={label("Button text size", "बटन आकार")}>{choice(type.buttonSize, ["0.75rem", "0.8125rem", "0.875rem", "1rem"], (value) => set("buttonSize", value))}</Field>
        <Field title={label("Line height", "लाइन उचाइ")}>{choice(type.lineHeight, ["1.15", "1.35", "1.45", "1.5", "1.55", "1.7"], (value) => set("lineHeight", value))}</Field>
        <Field title={label("Letter spacing", "अक्षर दूरी")}>{choice(type.letterSpacing, ["-0.03em", "-0.02em", "-0.01em", "0em", "0.04em", "0.12em"], (value) => set("letterSpacing", value))}</Field>
        <Field title={label("Heading color", "शीर्षक रङ")}><input className={input} value={type.headingColor} placeholder="#f3f7f4" onChange={(event) => set("headingColor", event.target.value)} /></Field>
        <Field title={label("Body color", "बडी रङ")}><input className={input} value={type.bodyColor} placeholder="#d5e0da" onChange={(event) => set("bodyColor", event.target.value)} /></Field>
      </div>
      <h3 className="font-semibold">{label("Mobile typography", "मोबाइल टाइपोग्राफी")}</h3>
      <div className="grid gap-3 md:grid-cols-3">
        <Field title={label("Heading size", "शीर्षक आकार")}>{choice(mobile.headingSize, ["2rem", "2.5rem", "3rem", "3.75rem", "4.5rem"], (value) => setMobile("headingSize", value))}</Field>
        <Field title={label("Section title size", "खण्ड शीर्षक आकार")}>{choice(mobile.sectionTitle, ["1.25rem", "1.35rem", "1.5rem", "1.65rem", "1.85rem", "2rem"], (value) => setMobile("sectionTitle", value))}</Field>
        <Field title={label("Section subtitle size", "खण्ड उपशीर्षक आकार")}>{choice(mobile.sectionSub, ["0.875rem", "0.95rem", "1rem", "1.125rem"], (value) => setMobile("sectionSub", value))}</Field>
        <Field title={label("Card title size", "कार्ड शीर्षक आकार")}>{choice(mobile.cardTitle, ["0.95rem", "1.0625rem", "1.125rem", "1.25rem"], (value) => setMobile("cardTitle", value))}</Field>
        <Field title={label("Card price size", "कार्ड मूल्य आकार")}>{choice(mobile.cardPrice, ["1rem", "1.125rem", "1.2rem", "1.35rem"], (value) => setMobile("cardPrice", value))}</Field>
        <Field title={label("Body text size", "बडी आकार")}>{choice(mobile.bodySize, ["0.875rem", "0.95rem", "1rem", "1.05rem", "1.125rem"], (value) => setMobile("bodySize", value))}</Field>
        <Field title={label("Button text size", "बटन आकार")}>{choice(mobile.buttonSize, ["0.75rem", "0.8125rem", "0.875rem", "1rem"], (value) => setMobile("buttonSize", value))}</Field>
        <Field title={label("Line height", "लाइन उचाइ")}>{choice(mobile.lineHeight, ["1.15", "1.35", "1.45", "1.5", "1.55", "1.7"], (value) => setMobile("lineHeight", value))}</Field>
        <Field title={label("Letter spacing", "अक्षर दूरी")}>{choice(mobile.letterSpacing, ["-0.03em", "-0.02em", "-0.01em", "0em", "0.04em", "0.12em"], (value) => setMobile("letterSpacing", value))}</Field>
      </div>
      <p className="text-sm text-muted">{label("Nepali text keeps a Devanagari font even when the Latin heading font is Outfit.", "Outfit छँदा पनि नेपाली पाठ देवनागरी फन्टमै रहन्छ।")}</p>
    </section>
  );
}

function HeaderEditor({ layout, library, favicon, onFavicon, onUploaded, onChange, label }: { layout: LayoutConfig; library: MediaItem[]; favicon: string; onFavicon: (url: string) => void; onUploaded: (url: string) => void; onChange: (next: LayoutConfig) => void; label: (en: string, np: string) => string }) {
  const header = layout.header;
  function set(next: LayoutConfig["header"]) {
    onChange({ ...layout, header: next });
  }
  function updateItem(id: string, patchItem: Partial<NavItem>) {
    set({ ...header, items: header.items.map((item) => item.id === id ? { ...item, ...patchItem } : item) });
  }
  async function saveFavicon(url: string) {
    onFavicon(url);
    const response = await fetch("/api/admin/appearance", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ site_favicon: url }) });
    if (!response.ok) onFavicon(favicon);
  }
  return (
    <section className="ks-card grid gap-4 p-5">
      <h2 className="text-xl font-semibold">{label("Header and navigation", "हेडर र नेभिगेसन")}</h2>
      <div>
        <p className="text-sm font-medium">{label("Browser icon (favicon)", "ब्राउजर आइकन (फेविकॉन)")}</p>
        <p className="mt-1 text-xs text-muted">{label("This is the small icon on the browser tab. A square PNG or JPG works best, and it saves immediately.", "यो ब्राउजर ट्याबको सानो आइकन हो। वर्गाकार PNG वा JPG ठीक रहन्छ, र यो तुरुन्त सुरक्षित हुन्छ।")}</p>
        <div className="mt-2">
          <ImagePick images={library} value={favicon} size="64×64" allowClear label={label} onUploaded={onUploaded} onChange={saveFavicon} />
        </div>
      </div>
      <div className="grid gap-3 md:grid-cols-3">
        <Field title={label("Background", "पृष्ठभूमि")}><input className={input} value={header.background} placeholder="#071311" onChange={(event) => set({ ...header, background: event.target.value })} /></Field>
        <Field title={label("Transparency", "पारदर्शिता")}><input type="range" min={0} max={100} value={header.opacity} onChange={(event) => set({ ...header, opacity: Number(event.target.value) })} /></Field>
        <Field title={label("Height", "उचाइ")}><input type="number" className={input} min={52} max={120} value={header.height} onChange={(event) => set({ ...header, height: Number(event.target.value) })} /></Field>
        <Field title={label("Logo size", "लोगो आकार")}><input type="number" className={input} min={24} max={72} value={header.logoSize} onChange={(event) => set({ ...header, logoSize: Number(event.target.value) })} /></Field>
        <Field title={label("Header button", "हेडर बटन")}><select className={input} value={header.buttonStyle} onChange={(event) => set({ ...header, buttonStyle: event.target.value === "outline" ? "outline" : "solid" })}><option value="solid">Solid</option><option value="outline">Outline</option></select></Field>
        <Field title={label("Mobile navigation", "मोबाइल नेभिगेसन")}><select className={input} value={header.mobileStyle} onChange={(event) => set({ ...header, mobileStyle: event.target.value === "sheet" ? "sheet" : "menu" })}><option value="menu">Menu</option><option value="sheet">Sheet</option></select></Field>
      </div>
      <div className="flex flex-wrap gap-4 text-sm">
        <label className="flex items-center gap-2"><input type="checkbox" checked={header.transparent} onChange={(event) => set({ ...header, transparent: event.target.checked })} />{label("Transparent header", "पारदर्शी हेडर")}</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={header.sticky} onChange={(event) => set({ ...header, sticky: event.target.checked })} />{label("Sticky header", "स्टिकी हेडर")}</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={header.showName} onChange={(event) => set({ ...header, showName: event.target.checked })} />{label("Show site name", "साइटको नाम देखाउनुहोस्")}</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={header.showContact} onChange={(event) => set({ ...header, showContact: event.target.checked })} />{label("Contact bar", "सम्पर्क पट्टी")}</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={header.showCta} onChange={(event) => set({ ...header, showCta: event.target.checked })} />{label("List property button", "सम्पत्ति सूची बटन")}</label>
      </div>
      <div>
        <div className="grid gap-3 md:grid-cols-3">
        <Field title={label("Contact phone", "सम्पर्क फोन")}><input className={input} value={header.contactPhone} onChange={(event) => set({ ...header, contactPhone: event.target.value })} /></Field>
        <Field title={label("Contact email", "सम्पर्क इमेल")}><input className={input} value={header.contactEmail} onChange={(event) => set({ ...header, contactEmail: event.target.value })} /></Field>
        <Field title={label("Contact place", "सम्पर्क स्थान")}><input className={input} value={header.contactPlace} onChange={(event) => set({ ...header, contactPlace: event.target.value })} /></Field>
        <Field title={label("List button, English", "सूची बटन, अङ्ग्रेजी")}><input className={input} value={header.ctaEn} onChange={(event) => set({ ...header, ctaEn: event.target.value })} /></Field>
        <Field title={label("List button, Nepali", "सूची बटन, नेपाली")}><input className={input} value={header.ctaNe} onChange={(event) => set({ ...header, ctaNe: event.target.value })} /></Field>
        <Field title={label("List button link", "सूची बटन लिंक")}><input className={input} value={header.ctaHref} onChange={(event) => set({ ...header, ctaHref: event.target.value })} /></Field>
      </div>
      <p className="text-sm font-medium">{label("Header logo", "हेडर लोगो")}</p>
        <p className="mt-1 text-xs text-muted">{label("Upload a logo or choose one from the library. The letter mark stays until a logo is selected.", "लोगो अपलोड गर्नुहोस् वा पुस्तकालयबाट छान्नुहोस्। लोगो नछानेसम्म अक्षर चिन्ह रहन्छ।")}</p>
        <div className="mt-2">
          <ImagePick images={library} value={header.logo} size="320×72" allowClear label={label} onUploaded={onUploaded} onChange={(url) => set({ ...header, logo: url })} />
        </div>
      </div>
      <div className="grid gap-3">
        {header.items.map((item, index) => (
          <div key={item.id} className="grid gap-2 rounded-2xl border border-line p-3 md:grid-cols-[1fr_1fr_1fr_auto]">
            <input className={input} value={item.labelEn} onChange={(event) => updateItem(item.id, { labelEn: event.target.value })} />
            <input className={input} value={item.labelNe} onChange={(event) => updateItem(item.id, { labelNe: event.target.value })} />
            <input className={input} value={item.href} disabled={item.system} onChange={(event) => updateItem(item.id, { href: event.target.value })} />
            <div className="flex items-center gap-2">
              <button type="button" className="text-xs" onClick={() => move(header.items, index, -1, (items) => set({ ...header, items }))}>↑</button>
              <button type="button" className="text-xs" onClick={() => move(header.items, index, 1, (items) => set({ ...header, items }))}>↓</button>
              <label className="text-xs"><input type="checkbox" checked={item.visible} onChange={(event) => updateItem(item.id, { visible: event.target.checked })} /> {label("Show", "देखाउनुहोस्")}</label>
              {!item.system && <button type="button" className="text-xs text-muted" onClick={() => set({ ...header, items: header.items.filter((entry) => entry.id !== item.id) })}>{label("Remove", "हटाउनुहोस्")}</button>}
            </div>
          </div>
        ))}
      </div>
      <button type="button" className="justify-self-start rounded-full border border-line px-4 py-2 text-sm" onClick={() => set({ ...header, items: [...header.items, { id: uid("nav"), href: "/", labelEn: "New link", labelNe: "नयाँ लिंक", visible: true, system: false }] })}>{label("Add link", "लिंक थप्नुहोस्")}</button>
    </section>
  );
}

function FooterEditor({ layout, library, onUploaded, onChange, label }: { layout: LayoutConfig; library: MediaItem[]; onUploaded: (url: string) => void; onChange: (next: LayoutConfig) => void; label: (en: string, np: string) => string }) {
  const footer = layout.footer;
  function set(next: LayoutConfig["footer"]) {
    onChange({ ...layout, footer: next });
  }
  function updateColumn(id: string, patchColumn: Partial<FooterColumn>) {
    set({ ...footer, columns: footer.columns.map((column) => column.id === id ? { ...column, ...patchColumn } : column) });
  }
  return (
    <section className="ks-card grid gap-4 p-5">
      <h2 className="text-xl font-semibold">{label("Footer", "फुटर")}</h2>
      <div className="grid gap-3 md:grid-cols-2">
        <Field title={label("Heading, English", "शीर्षक, अङ्ग्रेजी")}><input className={input} value={footer.headingEn} onChange={(event) => set({ ...footer, headingEn: event.target.value })} /></Field>
        <Field title={label("Heading, Nepali", "शीर्षक, नेपाली")}><input className={input} value={footer.headingNe} onChange={(event) => set({ ...footer, headingNe: event.target.value })} /></Field>
        <Field title={label("Description, English", "विवरण, अङ्ग्रेजी")}><textarea className={input} value={footer.descriptionEn} onChange={(event) => set({ ...footer, descriptionEn: event.target.value })} /></Field>
        <Field title={label("Description, Nepali", "विवरण, नेपाली")}><textarea className={input} value={footer.descriptionNe} onChange={(event) => set({ ...footer, descriptionNe: event.target.value })} /></Field>
        <Field title={label("Copyright", "प्रतिलिपि अधिकार")}><input className={input} value={footer.copyright} onChange={(event) => set({ ...footer, copyright: event.target.value })} /></Field>
        <Field title={label("Phone", "फोन")}><input className={input} value={footer.phone} onChange={(event) => set({ ...footer, phone: event.target.value })} /></Field>
        <Field title={label("Email", "इमेल")}><input className={input} value={footer.email} onChange={(event) => set({ ...footer, email: event.target.value })} /></Field>
        <Field title={label("Address", "ठेगाना")}><input className={input} value={footer.address} onChange={(event) => set({ ...footer, address: event.target.value })} /></Field>
        <Field title="Facebook"><input className={input} value={footer.facebook} onChange={(event) => set({ ...footer, facebook: event.target.value })} /></Field>
        <Field title="Instagram"><input className={input} value={footer.instagram} onChange={(event) => set({ ...footer, instagram: event.target.value })} /></Field>
        <Field title="YouTube"><input className={input} value={footer.youtube} onChange={(event) => set({ ...footer, youtube: event.target.value })} /></Field>
        <Field title={label("Background", "पृष्ठभूमि")}><input className={input} value={footer.background} onChange={(event) => set({ ...footer, background: event.target.value })} /></Field>
        <Field title={label("Text color", "पाठ रङ")}><input className={input} value={footer.text} onChange={(event) => set({ ...footer, text: event.target.value })} /></Field>
        <Field title={label("Muted color", "मधुरो रङ")}><input className={input} value={footer.muted} onChange={(event) => set({ ...footer, muted: event.target.value })} /></Field>
      </div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={footer.showLogo} onChange={(event) => set({ ...footer, showLogo: event.target.checked })} />{label("Show footer logo", "फुटर लोगो देखाउनुहोस्")}</label>
      <ImagePick images={library} value={footer.logo} size="320×72" allowClear label={label} onUploaded={onUploaded} onChange={(url) => set({ ...footer, logo: url, showLogo: url ? true : footer.showLogo })} />
      {footer.columns.map((column) => (
        <div key={column.id} className="grid gap-2 rounded-2xl border border-line p-3">
          <div className="grid gap-2 md:grid-cols-2">
            <input className={input} value={column.titleEn} onChange={(event) => updateColumn(column.id, { titleEn: event.target.value })} />
            <input className={input} value={column.titleNe} onChange={(event) => updateColumn(column.id, { titleNe: event.target.value })} />
          </div>
          {column.links.map((link) => (
            <div key={link.id} className="grid gap-2 md:grid-cols-[1fr_1fr_1fr_auto]">
              <input className={input} value={link.labelEn} onChange={(event) => updateLink(column, link, { labelEn: event.target.value })} />
              <input className={input} value={link.labelNe} onChange={(event) => updateLink(column, link, { labelNe: event.target.value })} />
              <input className={input} value={link.href} onChange={(event) => updateLink(column, link, { href: event.target.value })} />
              <button type="button" className="text-xs text-muted" onClick={() => updateColumn(column.id, { links: column.links.filter((entry) => entry.id !== link.id) })}>{label("Remove", "हटाउनुहोस्")}</button>
            </div>
          ))}
          <div className="flex gap-2">
            <button type="button" className="text-sm" onClick={() => updateColumn(column.id, { links: [...column.links, { id: uid("lnk"), href: "/", labelEn: "Link", labelNe: "लिंक" }] })}>{label("Add link", "लिंक थप्नुहोस्")}</button>
            <button type="button" className="text-sm text-muted" onClick={() => set({ ...footer, columns: footer.columns.filter((entry) => entry.id !== column.id) })}>{label("Remove column", "स्तम्भ हटाउनुहोस्")}</button>
          </div>
        </div>
      ))}
      <button type="button" className="justify-self-start rounded-full border border-line px-4 py-2 text-sm" onClick={() => set({ ...footer, columns: [...footer.columns, { id: uid("col"), titleEn: "Column", titleNe: "स्तम्भ", kind: "links", links: [] }] })}>{label("Add column", "स्तम्भ थप्नुहोस्")}</button>
    </section>
  );

  function updateLink(column: FooterColumn, link: FooterLink, patchLink: Partial<FooterLink>) {
    updateColumn(column.id, { links: column.links.map((entry) => entry.id === link.id ? { ...entry, ...patchLink } : entry) });
  }
}

function SectionEditor({
  layout, sectionId, setSectionId, library, onUploaded, onChange, label, text, samples, locale,
}: {
  layout: LayoutConfig;
  sectionId: string;
  setSectionId: (id: string) => void;
  library: MediaItem[];
  onUploaded: (url: string) => void;
  onChange: (next: LayoutConfig) => void;
  label: (en: string, np: string) => string;
  text: (en: string, np: string) => string;
  samples: { rent: CardProperty[]; sale: CardProperty[] };
  locale: string;
}) {
  const sections = layout.sections;
  const current = sections.find((section) => section.id === sectionId) || sections[0];
  const [addType, setAddType] = useState<SectionType>("businesses");
  function setSections(next: HomeSection[]) {
    onChange({ ...layout, sections: next });
  }
  function update(patchSection: Partial<HomeSection>) {
    if (!current) return;
    setSections(sections.map((section) => section.id === current.id ? { ...section, ...patchSection } : section));
  }
  return (
    <section className="grid gap-4">
      <div className="ks-card p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-semibold">{label("Homepage sections", "गृहपृष्ठ खण्डहरू")}</h2>
          <div className="flex flex-wrap items-center gap-2">
            <select className={`${input} w-auto`} value={addType} onChange={(event) => setAddType(event.target.value as SectionType)} aria-label={label("Section to add", "थप्ने खण्ड")}>
              {SECTION_GROUPS.map((group) => (
                <optgroup key={group.en} label={label(group.en, group.ne)}>
                  {group.items.map(([type, en, ne]) => <option key={type} value={type}>{label(en, ne)}</option>)}
                </optgroup>
              ))}
            </select>
            <button type="button" className="rounded-full border border-line px-3 py-1.5 text-sm" onClick={() => { const created = blankSection(addType); setSections([...sections, created]); setSectionId(created.id); }}>{label("Add section", "खण्ड थप्नुहोस्")}</button>
          </div>
        </div>
        <div className="grid gap-2">
          {sections.map((section, index) => (
            <div key={section.id} className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-sm ${current?.id === section.id ? "border-brand" : "border-line"}`}>
              <button
                type="button"
                draggable
                onDragStart={(event) => event.dataTransfer.setData("text/plain", String(index))}
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => {
                  event.preventDefault();
                  const from = Number(event.dataTransfer.getData("text/plain"));
                  if (Number.isNaN(from) || from === index) return;
                  const next = [...sections];
                  const [moved] = next.splice(from, 1);
                  next.splice(index, 0, moved);
                  setSections(next);
                }}
                className="min-w-0 flex-1 cursor-grab text-left"
                onClick={() => setSectionId(section.id)}
              >
                <span className="block truncate font-medium">{text(section.headingEn, section.headingNe) || section.type}</span>
                <span className="text-xs text-muted">{section.type}{section.visible ? "" : ` · ${label("hidden", "लुकाइएको")}`}</span>
              </button>
              <button type="button" onClick={() => { const copy = { ...section, id: uid("sec") }; const next = [...sections]; next.splice(index + 1, 0, copy); setSections(next); setSectionId(copy.id); }}>{label("Copy", "प्रतिलिपि")}</button>
              <button type="button" onClick={() => updateVisible(section)}>{section.visible ? label("Hide", "लुकाउनुहोस्") : label("Show", "देखाउनुहोस्")}</button>
              <button type="button" className="text-muted" onClick={() => { const next = sections.filter((entry) => entry.id !== section.id); setSections(next); setSectionId(next[0]?.id || ""); }}>{label("Delete", "मेट्नुहोस्")}</button>
            </div>
          ))}
        </div>
      </div>
      {current && (
        <div className="ks-card grid gap-3 p-5">
          <Field title={label("Section type", "खण्ड प्रकार")}>
            <select className={input} value={current.type} onChange={(event) => applyType(event.target.value as SectionType)}>
              {SECTION_GROUPS.map((group) => (
                <optgroup key={group.en} label={label(group.en, group.ne)}>
                  {group.items.map(([type, en, ne]) => <option key={type} value={type}>{label(en, ne)}</option>)}
                </optgroup>
              ))}
            </select>
          </Field>
          <div className="grid gap-3 md:grid-cols-2">
            <Field title={label("Heading, English", "शीर्षक, अङ्ग्रेजी")}><input className={input} value={current.headingEn} onChange={(event) => update({ headingEn: event.target.value })} /></Field>
            <Field title={label("Heading, Nepali", "शीर्षक, नेपाली")}><input className={input} value={current.headingNe} onChange={(event) => update({ headingNe: event.target.value })} /></Field>
            <Field title={label("Subheading, English", "उपशीर्षक, अङ्ग्रेजी")}><input className={input} value={current.subEn} onChange={(event) => update({ subEn: event.target.value })} /></Field>
            <Field title={label("Subheading, Nepali", "उपशीर्षक, नेपाली")}><input className={input} value={current.subNe} onChange={(event) => update({ subNe: event.target.value })} /></Field>
            <Field title={label("Button, English", "बटन, अङ्ग्रेजी")}><input className={input} value={current.buttonEn} onChange={(event) => update({ buttonEn: event.target.value })} /></Field>
            <Field title={label("Button, Nepali", "बटन, नेपाली")}><input className={input} value={current.buttonNe} onChange={(event) => update({ buttonNe: event.target.value })} /></Field>
            <Field title={label("Button link", "बटन लिंक")}><input className={input} value={current.href} onChange={(event) => update({ href: event.target.value })} /></Field>
            <Field title={label("Background", "पृष्ठभूमि")}><input className={input} value={current.bg} placeholder="#122422" onChange={(event) => update({ bg: event.target.value })} /></Field>
            <Field title={label("Spacing", "दूरी")}><select className={input} value={current.spacing} onChange={(event) => update({ spacing: event.target.value as HomeSection["spacing"] })}><option value="compact">Compact</option><option value="normal">Normal</option><option value="loose">Loose</option></select></Field>
            <Field title={label("Width", "चौडाइ")}><select className={input} value={current.width} onChange={(event) => update({ width: event.target.value as HomeSection["width"] })}><option value="contained">Contained</option><option value="full">Full</option></select></Field>
          </div>
          <Field title={label("Description, English", "विवरण, अङ्ग्रेजी")}><textarea className={input} value={current.descriptionEn} onChange={(event) => update({ descriptionEn: event.target.value })} /></Field>
          <Field title={label("Description, Nepali", "विवरण, नेपाली")}><textarea className={input} value={current.descriptionNe} onChange={(event) => update({ descriptionNe: event.target.value })} /></Field>
          <div className="flex flex-wrap gap-4 text-sm">
            <label className="flex items-center gap-2"><input type="checkbox" checked={current.desktop} onChange={(event) => update({ desktop: event.target.checked })} />{label("Desktop", "डेस्कटप")}</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={current.mobile} onChange={(event) => update({ mobile: event.target.checked })} />{label("Mobile", "मोबाइल")}</label>
          </div>
          {(current.type === "locations" || current.type === "categories") && (
            <TileStylePicker value={current.tileStyle} onChange={(tileStyle) => update({ tileStyle })} label={label} />
          )}
          <ImagePick images={library} value={current.image} size="1200×800" allowClear label={label} onUploaded={onUploaded} onChange={(url) => update({ image: url })} />
          {PROPERTY_CARD_TYPES.has(current.type) && (
            <CardLayoutEditor cards={current.cards || defaultCardLayout()} samples={current.type === "sale" ? samples.sale : samples.rent} locale={locale} onChange={(cards) => update({ cards })} label={label} />
          )}
          <p className="text-xs text-muted">{label("Listing, offer, and sponsored sections keep loading live database records.", "सूची, अफर र प्रायोजित खण्डहरू डाटाबेसबाट नै लोड हुन्छन्।")}</p>
        </div>
      )}
    </section>
  );

  function applyType(type: SectionType) {
    if (!current) return;
    const next = blankSection(type);
    const previous = blankSection(current.type);
    const keep = (value: string, oldValue: string, fresh: string) => value === oldValue || !value ? fresh : value;
    update({
      type,
      headingEn: keep(current.headingEn, previous.headingEn, next.headingEn),
      headingNe: keep(current.headingNe, previous.headingNe, next.headingNe),
      subEn: keep(current.subEn, previous.subEn, next.subEn),
      subNe: keep(current.subNe, previous.subNe, next.subNe),
      buttonEn: keep(current.buttonEn, previous.buttonEn, next.buttonEn),
      buttonNe: keep(current.buttonNe, previous.buttonNe, next.buttonNe),
      href: keep(current.href, previous.href, next.href),
      cards: PROPERTY_CARD_TYPES.has(type) ? current.cards || defaultCardLayout() : undefined,
    });
  }

  function updateVisible(section: HomeSection) {
    setSections(sections.map((entry) => entry.id === section.id ? { ...entry, visible: !entry.visible } : entry));
  }
}

function MediaEditor({
  items, query, setQuery, category, setCategory, picked, setPicked, onLibrary, label,
}: {
  items: MediaItem[];
  query: string;
  setQuery: (value: string) => void;
  category: string;
  setCategory: (value: string) => void;
  picked: string;
  setPicked: (value: string) => void;
  onLibrary: (items: MediaItem[]) => void;
  label: (en: string, np: string) => string;
}) {
  const selected = items.find((item) => item.url === picked) || items[0];
  const [description, setDescription] = useState(selected?.description || "");
  const [cat, setCat] = useState(selected?.category || "general");
  const [note, setNote] = useState("");

  async function saveMeta() {
    if (!selected) return;
    const response = await fetch("/api/admin/media", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url: selected.url, category: cat, description }) });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) { setNote(body.error || "Save failed"); return; }
    onLibrary(body.items || []);
    setNote(label("Image details saved.", "तस्बिर विवरण सुरक्षित भयो।"));
  }

  async function upload(file: File) {
    const form = new FormData();
    form.set("file", file);
    const response = await fetch("/api/admin/media", { method: "POST", body: form });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) { setNote(body.error || "Upload failed"); return; }
    onLibrary(body.items || []);
    setPicked(body.url);
    setNote(label("Image uploaded. Choose it from a section or the footer.", "तस्बिर अपलोड भयो। खण्ड वा फुटरबाट छान्नुहोस्।"));
  }

  async function remove() {
    if (!selected) return;
    if (selected.used && !window.confirm(label("This image is used on the published site. Remove it anyway?", "यो तस्बिर प्रकाशित साइटमा प्रयोग भएको छ। तैपनि हटाउने?"))) return;
    const response = await fetch("/api/admin/media", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url: selected.url, confirm: selected.used }) });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) { setNote(body.error || "Delete failed"); return; }
    onLibrary(body.items || []);
    setPicked("");
    setNote(label("Image removed.", "तस्बिर हट्यो।"));
  }

  return (
    <section className="ks-card grid gap-4 p-5">
      <h2 className="text-xl font-semibold">{label("Media library", "मिडिया पुस्तकालय")}</h2>
      <div className="grid gap-3 md:grid-cols-[1fr_180px]">
        <input className={input} value={query} placeholder={label("Search images", "तस्बिर खोज्नुहोस्")} onChange={(event) => setQuery(event.target.value)} />
        <select className={input} value={category} onChange={(event) => setCategory(event.target.value)}>
          {["all", "general", "property", "business", "hero", "footer"].map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
      </div>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {items.map((item) => (
          <button key={item.url} type="button" onClick={() => { setPicked(item.url); setDescription(item.description); setCat(item.category); }} className={`overflow-hidden rounded-xl border ${selected?.url === item.url ? "border-brand" : "border-line"}`}>
            <img src={item.url} alt="" className="h-20 w-full object-cover" />
          </button>
        ))}
      </div>
      {selected && (
        <div className="grid gap-3 md:grid-cols-[180px_1fr]">
          <img src={selected.url} alt="" className="h-40 w-full rounded-2xl object-cover" />
          <div className="grid gap-2">
            <p className="truncate text-xs text-muted">{selected.url}{selected.used ? ` · ${label("used", "प्रयोगमा")}` : ` · ${label("unused", "प्रयोगमा छैन")}`}</p>
            <select className={input} value={cat} onChange={(event) => setCat(event.target.value)}>
              {["general", "property", "business", "hero", "footer"].map((item) => <option key={item}>{item}</option>)}
            </select>
            <textarea className={input} value={description} onChange={(event) => setDescription(event.target.value)} placeholder={label("Description", "विवरण")} />
            <div className="flex flex-wrap gap-2">
              <button type="button" className="rounded-full border border-line px-3 py-1.5 text-sm" onClick={saveMeta}>{label("Save details", "विवरण सुरक्षित")}</button>
              <label className="rounded-full border border-line px-3 py-1.5 text-sm">{label("Replace", "बदल्नुहोस्")}<input type="file" accept="image/*" className="hidden" onChange={(event) => { const file = event.target.files?.[0]; if (file) upload(file); }} /></label>
              <button type="button" className="rounded-full px-3 py-1.5 text-sm text-muted" onClick={remove}>{label("Delete", "मेट्नुहोस्")}</button>
            </div>
          </div>
        </div>
      )}
      <div className="grid justify-items-start gap-1">
        <label className="rounded-full bg-brand px-4 py-2 text-sm text-on-brand">{label("Upload image", "तस्बिर अपलोड")}<input type="file" accept="image/*" className="hidden" onChange={(event) => { const file = event.target.files?.[0]; if (file) upload(file); }} /></label>
        <ImageSizeHint size="1200×800" />
      </div>
      {note && <p className="text-sm text-muted">{note}</p>}
    </section>
  );
}

function PublishPanel({ log, previous, dirty, label, onRestore }: { log: HistoryEntry[]; previous: boolean; dirty: boolean; label: (en: string, np: string) => string; onRestore: () => void }) {
  return (
    <section className="ks-card grid gap-4 p-5">
      <h2 className="text-xl font-semibold">{label("Publishing", "प्रकाशन")}</h2>
      <p className="text-sm text-muted">{dirty ? label("You have unpublished edits.", "अप्रकाशित सम्पादन छ।") : label("The editor matches the last saved draft or published layout.", "सम्पादक पछिल्लो सुरक्षित ड्राफ्ट वा प्रकाशित लेआउटसँग मिल्छ।")}</p>
      <p className="text-sm text-muted">{label("The public website reads only the published configuration. Theme and hero still save from the Theme module.", "सार्वजनिक वेबसाइटले प्रकाशित कन्फिगरेसन मात्र पढ्छ। थिम र हीरो थिम मोडुलबाट नै सुरक्षित हुन्छ।")}</p>
      <button type="button" disabled={!previous} onClick={onRestore} className="justify-self-start rounded-full border border-line px-4 py-2 text-sm disabled:opacity-50">{label("Restore previous published version", "अघिल्लो प्रकाशित संस्करण फर्काउनुहोस्")}</button>
      <div className="grid gap-2">
        {log.length === 0 && <p className="text-sm text-muted">{label("No publish history yet.", "अहिलेसम्म प्रकाशन इतिहास छैन।")}</p>}
        {log.map((entry) => (
          <p key={`${entry.at}-${entry.summary}`} className="text-sm"><span className="text-muted">{entry.at.slice(0, 16).replace("T", " ")}</span> · {entry.actor} · {entry.summary}</p>
        ))}
      </div>
    </section>
  );
}

function Preview({ layout, device, setDevice }: { layout: LayoutConfig; device: "desktop" | "tablet" | "mobile"; setDevice: (value: "desktop" | "tablet" | "mobile") => void }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const pane = useRef<HTMLDivElement>(null);
  const [pageHeight, setPageHeight] = useState(2200);
  const [scale, setScale] = useState(0.34);
  const width = device === "mobile" ? 390 : device === "tablet" ? 834 : 1280;

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (event.data?.type === "khojsewa-preview-height" && Number(event.data.height) > 400) setPageHeight(Number(event.data.height));
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  useEffect(() => {
    const box = pane.current;
    if (!box) return;
    const measure = () => setScale(Math.max(0.2, box.clientWidth / width));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    return () => observer.disconnect();
  }, [width]);

  useEffect(() => {
    frame.current?.contentWindow?.postMessage({ type: "khojsewa-layout", layout }, window.location.origin);
  }, [layout]);

  return (
    <aside className="min-w-0">
      <div className="lg:fixed lg:bottom-4 lg:right-6 lg:top-24 lg:z-30 lg:flex lg:w-[460px] lg:flex-col">
        <div className="mb-2 flex gap-1">
          {(["desktop", "tablet", "mobile"] as const).map((item) => (
            <button key={item} type="button" onClick={() => setDevice(item)} className={`rounded-full px-3 py-1 text-xs ${device === item ? "bg-chip font-medium" : "text-muted"}`}>{item}</button>
          ))}
        </div>
        <div ref={pane} className="min-h-[520px] overflow-auto rounded-3xl border border-line bg-bg lg:min-h-0 lg:flex-1">
          <div className="relative" style={{ width: width * scale, height: pageHeight * scale }}>
            <iframe
              ref={frame}
              title="Live website preview"
              src="/builder-preview?embed=1"
              className="absolute left-0 top-0 border-0 bg-bg"
              style={{ width, height: pageHeight, transform: `scale(${scale})`, transformOrigin: "top left" }}
              suppressHydrationWarning
              onLoad={() => frame.current?.contentWindow?.postMessage({ type: "khojsewa-layout", layout }, window.location.origin)}
            />
          </div>
        </div>
      </div>
    </aside>
  );
}

function ImagePick({ images, value, onChange, onUploaded, label, allowClear = false, size }: { images: MediaItem[]; value: string; onChange: (url: string) => void; onUploaded: (url: string) => void; label: (en: string, np: string) => string; allowClear?: boolean; size?: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function upload(file: File) {
    const form = new FormData();
    form.set("file", file);
    setBusy(true);
    setError("");
    const response = await fetch("/api/admin/media", { method: "POST", body: form });
    const body = await response.json().catch(() => ({}));
    setBusy(false);
    if (!response.ok || !body.url) {
      setError(body.error || label("Upload failed", "अपलोड भएन"));
      return;
    }
    onUploaded(body.url);
    onChange(body.url);
  }
  return (
    <div className="grid gap-2">
      {value && <img src={value} alt="" className="h-24 max-w-full rounded-lg bg-white object-contain" />}
      <div className="flex flex-wrap gap-2">
        {allowClear && <button type="button" onClick={() => onChange("")} className={`grid h-12 w-12 place-items-center rounded-lg border text-[10px] ${value ? "border-line" : "border-brand"}`}>{label("None", "छैन")}</button>}
        {images.slice(0, 8).map((item) => (
          <button key={item.url} type="button" onClick={() => onChange(item.url)} className={`h-12 w-12 overflow-hidden rounded-lg border ${value === item.url ? "border-brand" : "border-line"}`}>
            <img src={item.url} alt="" className="h-full w-full object-cover" />
          </button>
        ))}
      </div>
      <label className="justify-self-start rounded-full border border-line px-3 py-1.5 text-sm">
        {busy ? label("Uploading…", "अपलोड हुँदैछ…") : label("Upload image", "तस्बिर अपलोड")}
        <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="hidden" disabled={busy} onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ""; if (file) upload(file); }} />
      </label>
      {size ? <ImageSizeHint size={size} /> : null}
      {error && <p className="text-xs text-muted">{error}</p>}
    </div>
  );
}

function move<T>(items: T[], index: number, direction: number, apply: (next: T[]) => void) {
  const target = index + direction;
  if (target < 0 || target >= items.length) return;
  const next = [...items];
  const [item] = next.splice(index, 1);
  next.splice(target, 0, item);
  apply(next);
}
