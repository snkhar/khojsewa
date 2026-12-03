"use client";

import { useState } from "react";
import { HeroCarousel } from "@/components/hero-carousel";
import { blankHeroSlide, type HeroChip, type HeroSlide, type LayoutConfig } from "@/lib/builder-config";

type MediaItem = { url: string; category: string; description: string; used: boolean };
const input = "w-full rounded-xl border border-line bg-bg px-3 py-2 text-sm";

export function HeroSliderEditor({
  layout,
  library,
  onChange,
  onUploaded,
  label,
}: {
  layout: LayoutConfig;
  library: MediaItem[];
  onChange: (next: LayoutConfig) => void;
  onUploaded: (url: string) => void;
  label: (en: string, np: string) => string;
}) {
  const hero = layout.heroSlider;
  const [open, setOpen] = useState(hero.slides[0]?.id || "");
  const [preview, setPreview] = useState("");
  const [band, setBand] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const heights = { desktop: hero.heightDesktop || hero.height, tablet: hero.heightTablet || hero.height, mobile: hero.heightMobile || 520, minDesktop: hero.minHeightDesktop || hero.height, minMobile: hero.minHeightMobile || 440 };
  function setHero(next: LayoutConfig["heroSlider"]) {
    onChange({ ...layout, heroSlider: next });
  }
  function update(id: string, patch: Partial<HeroSlide>) {
    setHero({ ...hero, slides: hero.slides.map((slide) => slide.id === id ? { ...slide, ...patch } : slide) });
  }
  function move(from: number, to: number) {
    if (to < 0 || to >= hero.slides.length || from === to) return;
    const slides = [...hero.slides];
    const [item] = slides.splice(from, 1);
    slides.splice(to, 0, item);
    setHero({ ...hero, slides });
  }
  return (
    <section className="ks-card grid min-w-0 gap-4 p-5">
      <div>
        <h2 className="text-xl font-semibold">{label("Homepage hero slider", "गृहपृष्ठ हिरो स्लाइडर")}</h2>
        <p className="mt-1 text-sm text-muted">{label("Each slide is independent. Draft stays private until you publish.", "हरेक स्लाइड स्वतन्त्र छ। प्रकाशित नगरेसम्म ड्राफ्ट सार्वजनिक हुँदैन।")}</p>
      </div>
      <div className="flex flex-wrap gap-4 text-sm">
        <label className="flex items-center gap-2"><input type="checkbox" checked={hero.enabled} onChange={(event) => setHero({ ...hero, enabled: event.target.checked })} />{label("Show hero slider", "हिरो स्लाइडर देखाउनुहोस्")}</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={hero.autoplay} onChange={(event) => setHero({ ...hero, autoplay: event.target.checked })} />{label("Autoplay", "स्वतः चल्ने")}</label>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <label className="grid gap-1 text-sm"><span className="text-muted">{label("Seconds between slides", "स्लाइड अन्तर, सेकेन्ड")}</span><input className={input} type="number" min={3} max={20} value={hero.interval} onChange={(event) => setHero({ ...hero, interval: Number(event.target.value) })} /></label>
        <label className="grid gap-1 text-sm"><span className="text-muted">{label("Desktop hero height", "डेस्कटप हिरो उचाइ")}</span><input className={input} type="number" min={460} max={860} value={hero.heightDesktop || hero.height} onChange={(event) => { const heightDesktop = Number(event.target.value); setHero({ ...hero, heightDesktop, height: heightDesktop }); }} /></label>
        <label className="grid gap-1 text-sm"><span className="text-muted">{label("Tablet hero height", "ट्याब्लेट हिरो उचाइ")}</span><input className={input} type="number" min={420} max={860} value={hero.heightTablet || 600} onChange={(event) => setHero({ ...hero, heightTablet: Number(event.target.value) })} /></label>
        <label className="grid gap-1 text-sm"><span className="text-muted">{label("Mobile hero height", "मोबाइल हिरो उचाइ")}</span><input className={input} type="number" min={360} max={760} value={hero.heightMobile || 520} onChange={(event) => setHero({ ...hero, heightMobile: Number(event.target.value) })} /></label>
        <label className="grid gap-1 text-sm"><span className="text-muted">{label("Desktop minimum height", "डेस्कटप न्यूनतम उचाइ")}</span><input className={input} type="number" min={420} max={860} value={hero.minHeightDesktop || 560} onChange={(event) => setHero({ ...hero, minHeightDesktop: Number(event.target.value) })} /></label>
        <label className="grid gap-1 text-sm"><span className="text-muted">{label("Mobile minimum height", "मोबाइल न्यूनतम उचाइ")}</span><input className={input} type="number" min={320} max={700} value={hero.minHeightMobile || 440} onChange={(event) => setHero({ ...hero, minHeightMobile: Number(event.target.value) })} /></label>
      </div>
      <p className="text-xs text-muted">{label("Height is a minimum. Taller content is not clipped. Mobile uses its own height so the banner does not fill the phone.", "उचाइ न्यूनतम हो। अग्ला सामग्री काटिँदैन। मोबाइलले आफ्नै उचाइ प्रयोग गर्छ।")}</p>
      <div className="grid gap-3">
        {hero.slides.map((slide, index) => (
          <article
            key={slide.id}
            draggable
            onDragStart={(event) => event.dataTransfer.setData("text/plain", String(index))}
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => { event.preventDefault(); move(Number(event.dataTransfer.getData("text/plain")), index); }}
            className="grid gap-3 rounded-2xl border border-line p-3"
          >
            <div className="flex flex-wrap items-center gap-3">
              {slide.image && <img src={slide.image} alt="" className="h-14 w-24 rounded-lg object-cover" />}
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{slide.name}</p>
                <p className="text-xs text-muted">{slide.visible ? label("Active", "सक्रिय") : label("Hidden", "लुकाइएको")} · {index + 1}</p>
              </div>
              <button type="button" className="text-xs" onClick={() => move(index, index - 1)}>↑</button>
              <button type="button" className="text-xs" onClick={() => move(index, index + 1)}>↓</button>
              <button type="button" className="text-xs" onClick={() => setOpen(open === slide.id ? "" : slide.id)}>{label("Edit", "सम्पादन")}</button>
              <button type="button" className="text-xs" onClick={() => { const copy = { ...slide, id: `hero-${Date.now().toString(36)}`.slice(0, 40), name: `${slide.name} copy`, chips: slide.chips.map((item) => ({ ...item })) }; const slides = [...hero.slides]; slides.splice(index + 1, 0, copy); setHero({ ...hero, slides }); setOpen(copy.id); }}>{label("Duplicate", "प्रतिलिपि")}</button>
              <button type="button" className="text-xs" onClick={() => setPreview(preview === slide.id ? "" : slide.id)}>{label("Preview", "पूर्वावलोकन")}</button>
              <button type="button" className="text-xs text-muted" onClick={() => setHero({ ...hero, slides: hero.slides.filter((item) => item.id !== slide.id) })}>{label("Delete", "मेट्नुहोस्")}</button>
            </div>
            {preview === slide.id && (
              <div className="grid gap-2">
                <div className="flex gap-2 text-xs">
                  {(["desktop", "tablet", "mobile"] as const).map((item) => <button key={item} type="button" className={`rounded-full px-3 py-1 ${band === item ? "bg-chip" : "text-muted"}`} onClick={() => setBand(item)}>{item}</button>)}
                </div>
                <div style={{ maxWidth: band === "mobile" ? 390 : band === "tablet" ? 768 : "100%" }}>
                  <HeroCarousel slides={[{ ...slide, visible: true }]} autoplay={false} interval={hero.interval} height={heights.desktop} heights={heights} cities={[]} categories={[]} previewBand={band} />
                </div>
              </div>
            )}
            {open === slide.id && <SlideFields slide={slide} library={library} label={label} onUploaded={onUploaded} onChange={(patch) => update(slide.id, patch)} />}
          </article>
        ))}
      </div>
      <button type="button" className="justify-self-start rounded-full border border-line px-4 py-2 text-sm" onClick={() => { const slide = { ...blankHeroSlide(hero.slides.length), id: `hero-${Date.now().toString(36)}`.slice(0, 40) }; setHero({ ...hero, slides: [...hero.slides, slide] }); setOpen(slide.id); }}>{label("Add slide", "स्लाइड थप्नुहोस्")}</button>
    </section>
  );
}

function SlideFields({ slide, library, label, onUploaded, onChange }: { slide: HeroSlide; library: MediaItem[]; label: (en: string, np: string) => string; onUploaded: (url: string) => void; onChange: (patch: Partial<HeroSlide>) => void }) {
  return (
    <div className="grid gap-3 border-t border-line pt-3">
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={slide.visible} onChange={(event) => onChange({ visible: event.target.checked })} />{label("Active", "सक्रिय")}</label>
      <div className="flex flex-wrap gap-4 text-sm">
        <label className="flex items-center gap-2"><input type="checkbox" checked={slide.desktop} onChange={(event) => onChange({ desktop: event.target.checked })} />{label("Desktop", "डेस्कटप")}</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={slide.mobile} onChange={(event) => onChange({ mobile: event.target.checked })} />{label("Mobile", "मोबाइल")}</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={slide.showSearch} onChange={(event) => onChange({ showSearch: event.target.checked })} />{label("Property search", "सम्पत्ति खोज")}</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={slide.showButton} onChange={(event) => onChange({ showButton: event.target.checked })} />{label("Button", "बटन")}</label>
      </div>
      <label className="grid gap-1 text-sm"><span className="text-muted">{label("Slide name", "स्लाइडको नाम")}</span><input className={input} value={slide.name} onChange={(event) => onChange({ name: event.target.value })} /></label>
      <Upload title={label("Desktop background", "डेस्कटप पृष्ठभूमि")} value={slide.image} library={library} label={label} onUploaded={onUploaded} onChange={(image) => onChange({ image })} />
      <Upload title={label("Mobile background", "मोबाइल पृष्ठभूमि")} value={slide.mobileImage} library={library} label={label} onUploaded={onUploaded} onChange={(mobileImage) => onChange({ mobileImage })} />
      <div className="grid gap-3 md:grid-cols-2">
        <label className="grid gap-1 text-sm"><span className="text-muted">{label("Desktop image position", "डेस्कटप तस्बिरको स्थान")}</span><select className={input} value={slide.imagePosition} onChange={(event) => onChange({ imagePosition: event.target.value })}>{["center", "top", "bottom", "left", "right", "center top"].map((item) => <option key={item}>{item}</option>)}</select></label>
        <label className="grid gap-1 text-sm"><span className="text-muted">{label("Mobile image position", "मोबाइल तस्बिरको स्थान")}</span><select className={input} value={slide.imagePositionMobile || "center"} onChange={(event) => onChange({ imagePositionMobile: event.target.value })}>{["center", "top", "bottom", "left", "right", "center top"].map((item) => <option key={item}>{item}</option>)}</select></label>
        <label className="grid gap-1 text-sm"><span className="text-muted">{label("Image size", "तस्बिरको आकार")}</span><select className={input} value={slide.imageSize} onChange={(event) => onChange({ imageSize: event.target.value === "contain" ? "contain" : "cover" })}><option value="cover">cover</option><option value="contain">contain</option></select></label>
        <label className="grid gap-1 text-sm"><span className="text-muted">{label("Overlay color", "ओभरले रङ")}</span><input className={input} value={slide.overlay} onChange={(event) => onChange({ overlay: event.target.value })} /></label>
        <label className="grid gap-1 text-sm"><span className="text-muted">{label("Overlay opacity", "ओभरले पारदर्शिता")} {slide.overlayOpacity}</span><input type="range" min={0} max={80} value={slide.overlayOpacity} onChange={(event) => onChange({ overlayOpacity: Number(event.target.value) })} /></label>
        <label className="grid gap-1 text-sm"><span className="text-muted">{label("Badge, English", "ब्याज, अङ्ग्रेजी")}</span><input className={input} value={slide.badgeEn} onChange={(event) => onChange({ badgeEn: event.target.value })} /></label>
        <label className="grid gap-1 text-sm"><span className="text-muted">{label("Badge, Nepali", "ब्याज, नेपाली")}</span><input className={input} value={slide.badgeNe} onChange={(event) => onChange({ badgeNe: event.target.value })} /></label>
        <label className="grid gap-1 text-sm md:col-span-2"><span className="text-muted">{label("Heading, English", "शीर्षक, अङ्ग्रेजी")}</span><textarea className={input} value={slide.headingEn} onChange={(event) => onChange({ headingEn: event.target.value })} /></label>
        <label className="grid gap-1 text-sm md:col-span-2"><span className="text-muted">{label("Heading, Nepali", "शीर्षक, नेपाली")}</span><textarea className={input} value={slide.headingNe} onChange={(event) => onChange({ headingNe: event.target.value })} /></label>
        <label className="grid gap-1 text-sm"><span className="text-muted">{label("Highlighted words, English", "रङ लगाउने शब्द, अङ्ग्रेजी")}</span><input className={input} value={slide.highlightEn} onChange={(event) => onChange({ highlightEn: event.target.value })} /></label>
        <label className="grid gap-1 text-sm"><span className="text-muted">{label("Highlighted words, Nepali", "रङ लगाउने शब्द, नेपाली")}</span><input className={input} value={slide.highlightNe} onChange={(event) => onChange({ highlightNe: event.target.value })} /></label>
        <label className="grid gap-1 text-sm"><span className="text-muted">{label("Highlight color", "हाइलाइट रङ")}</span><input className={input} value={slide.highlightColor} onChange={(event) => onChange({ highlightColor: event.target.value })} /></label>
        <label className="grid gap-1 text-sm"><span className="text-muted">{label("Heading color", "शीर्षक रङ")}</span><input className={input} value={slide.headingColor} onChange={(event) => onChange({ headingColor: event.target.value })} /></label>
        <label className="grid gap-1 text-sm"><span className="text-muted">{label("Text color", "पाठ रङ")}</span><input className={input} value={slide.textColor} onChange={(event) => onChange({ textColor: event.target.value })} /></label>
        <label className="grid gap-1 text-sm md:col-span-2"><span className="text-muted">{label("Subtitle, English", "उपशीर्षक, अङ्ग्रेजी")}</span><textarea className={input} value={slide.subEn} onChange={(event) => onChange({ subEn: event.target.value })} /></label>
        <label className="grid gap-1 text-sm md:col-span-2"><span className="text-muted">{label("Subtitle, Nepali", "उपशीर्षक, नेपाली")}</span><textarea className={input} value={slide.subNe} onChange={(event) => onChange({ subNe: event.target.value })} /></label>
        <label className="grid gap-1 text-sm"><span className="text-muted">{label("Text alignment", "पाठ पङ्क्ति")}</span><select className={input} value={slide.align} onChange={(event) => onChange({ align: event.target.value === "center" ? "center" : "left" })}><option value="left">Left</option><option value="center">Center</option></select></label>
        <label className="grid gap-1 text-sm"><span className="text-muted">{label("Content width", "सामग्री चौडाइ")}</span><input className={input} type="number" min={420} max={960} value={slide.contentWidth} onChange={(event) => onChange({ contentWidth: Number(event.target.value) })} /></label>
        <label className="grid gap-1 text-sm"><span className="text-muted">{label("Heading size", "शीर्षक आकार")}</span><select className={input} value={slide.headingSize} onChange={(event) => onChange({ headingSize: event.target.value })}>{["2rem", "2.5rem", "3rem", "3.75rem", "4.5rem"].map((size) => <option key={size}>{size}</option>)}</select></label>
        <label className="grid gap-1 text-sm"><span className="text-muted">{label("Heading weight", "शीर्षक मोटाइ")}</span><select className={input} value={slide.headingWeight} onChange={(event) => onChange({ headingWeight: event.target.value })}>{["400", "500", "600", "700"].map((size) => <option key={size}>{size}</option>)}</select></label>
        <label className="grid gap-1 text-sm"><span className="text-muted">{label("Button text, English", "बटन, अङ्ग्रेजी")}</span><input className={input} value={slide.buttonEn} onChange={(event) => onChange({ buttonEn: event.target.value })} /></label>
        <label className="grid gap-1 text-sm"><span className="text-muted">{label("Button text, Nepali", "बटन, नेपाली")}</span><input className={input} value={slide.buttonNe} onChange={(event) => onChange({ buttonNe: event.target.value })} /></label>
        <label className="grid gap-1 text-sm"><span className="text-muted">{label("Button link", "बटन लिंक")}</span><input className={input} value={slide.buttonHref} onChange={(event) => onChange({ buttonHref: event.target.value })} /></label>
        <label className="grid gap-1 text-sm"><span className="text-muted">{label("Button color", "बटन रङ")}</span><input className={input} value={slide.buttonBg} onChange={(event) => onChange({ buttonBg: event.target.value })} /></label>
        <label className="grid gap-1 text-sm"><span className="text-muted">{label("Button text color", "बटन पाठ रङ")}</span><input className={input} value={slide.buttonColor} onChange={(event) => onChange({ buttonColor: event.target.value })} /></label>
        <label className="grid gap-1 text-sm"><span className="text-muted">{label("Button border", "बटन किनारा")}</span><input className={input} value={slide.buttonBorder} onChange={(event) => onChange({ buttonBorder: event.target.value })} /></label>
        <label className="grid gap-1 text-sm"><span className="text-muted">{label("Button icon", "बटन आइकन")}</span><input className={input} value={slide.buttonIcon} onChange={(event) => onChange({ buttonIcon: event.target.value })} /></label>
        <label className="grid gap-1 text-sm"><span className="text-muted">{label("Search button, English", "खोज बटन, अङ्ग्रेजी")}</span><input className={input} value={slide.searchButtonEn} onChange={(event) => onChange({ searchButtonEn: event.target.value })} /></label>
        <label className="grid gap-1 text-sm"><span className="text-muted">{label("Search button, Nepali", "खोज बटन, नेपाली")}</span><input className={input} value={slide.searchButtonNe} onChange={(event) => onChange({ searchButtonNe: event.target.value })} /></label>
      </div>
      <ChipFields chips={slide.chips} label={label} onChange={(chips) => onChange({ chips })} />
    </div>
  );
}

function ChipFields({ chips, label, onChange }: { chips: HeroChip[]; label: (en: string, np: string) => string; onChange: (chips: HeroChip[]) => void }) {
  return (
    <div className="grid gap-2">
      <p className="text-sm font-medium">{label("Supporting labels", "सहायक शब्द")}</p>
      {chips.map((chip, index) => (
        <div key={chip.id} className="grid gap-2 md:grid-cols-[4rem_1fr_1fr_auto]">
          <input className={input} value={chip.icon} aria-label="Icon" onChange={(event) => onChange(chips.map((item, itemIndex) => itemIndex === index ? { ...item, icon: event.target.value } : item))} />
          <input className={input} value={chip.labelEn} onChange={(event) => onChange(chips.map((item, itemIndex) => itemIndex === index ? { ...item, labelEn: event.target.value } : item))} />
          <input className={input} value={chip.labelNe} onChange={(event) => onChange(chips.map((item, itemIndex) => itemIndex === index ? { ...item, labelNe: event.target.value } : item))} />
          <button type="button" className="text-xs text-muted" onClick={() => onChange(chips.filter((_, itemIndex) => itemIndex !== index))}>{label("Remove", "हटाउनुहोस्")}</button>
        </div>
      ))}
      {chips.length < 4 && <button type="button" className="justify-self-start text-sm" onClick={() => onChange([...chips, { id: `chip-${Date.now().toString(36)}`, icon: "✓", labelEn: "Label", labelNe: "शब्द" }])}>{label("Add label", "शब्द थप्नुहोस्")}</button>}
    </div>
  );
}

function Upload({ title, value, library, label, onUploaded, onChange }: { title: string; value: string; library: MediaItem[]; label: (en: string, np: string) => string; onUploaded: (url: string) => void; onChange: (url: string) => void }) {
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
      <p className="text-sm font-medium">{title}</p>
      {value && <img src={value} alt="" className="h-28 w-full rounded-xl object-cover" />}
      <div className="flex flex-wrap gap-2">
        <button type="button" className="rounded-lg border border-line px-3 py-1 text-xs" onClick={() => onChange("")}>{label("Remove image", "तस्बिर हटाउनुहोस्")}</button>
        {library.slice(0, 6).map((item) => (
          <button key={item.url} type="button" onClick={() => onChange(item.url)} className={`h-12 w-12 overflow-hidden rounded-lg border ${value === item.url ? "border-brand" : "border-line"}`}>
            <img src={item.url} alt="" className="h-full w-full object-cover" />
          </button>
        ))}
      </div>
      <label className="justify-self-start rounded-full border border-line px-3 py-1.5 text-sm">
        {busy ? label("Uploading…", "अपलोड हुँदैछ…") : label("Upload image", "तस्बिर अपलोड")}
        <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="hidden" disabled={busy} onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ""; if (file) upload(file); }} />
      </label>
      <input className={input} value={value} placeholder="https:// or /uploads/..." onChange={(event) => onChange(event.target.value)} />
      {error && <p className="text-xs text-muted">{error}</p>}
    </div>
  );
}
