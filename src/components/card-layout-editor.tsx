"use client";

import { useState } from "react";
import { PropertyGrid } from "@/components/property-grid";
import { PropertyImage } from "@/components/property-image";
import { CARD_FIELDS, defaultCardLayout, type CardField, type CardLayout } from "@/lib/builder-config";
import type { CardProperty } from "@/lib/types";

const input = "w-full rounded-xl border border-line bg-bg px-3 py-2 text-sm";
const NAMES: Record<CardField, [string, string]> = {
  image: ["Property image", "तस्बिर"],
  badge: ["Rent/Sale badge", "भाडा/बिक्री ब्याज"],
  type: ["Property type", "प्रकार"],
  title: ["Title", "शीर्षक"],
  location: ["Location", "स्थान"],
  price: ["Price", "मूल्य"],
  bedrooms: ["Bedrooms", "शयनकक्ष"],
  bathrooms: ["Bathrooms", "बाथरूम"],
  area: ["Area", "क्षेत्रफल"],
  posted: ["Posted date", "प्रकाशित मिति"],
  verified: ["Verified badge", "जाँचिएको ब्याज"],
  button: ["Details button", "विवरण बटन"],
};

export function CardLayoutEditor({
  cards,
  samples,
  locale,
  onChange,
  label,
}: {
  cards: CardLayout;
  samples: CardProperty[];
  locale: string;
  onChange: (next: CardLayout) => void;
  label: (en: string, np: string) => string;
}) {
  const [band, setBand] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const enabled = new Set(cards.fields);
  function toggle(field: CardField) {
    const fields = enabled.has(field) ? cards.fields.filter((item) => item !== field) : [...cards.fields, field];
    onChange({ ...cards, fields, showButton: field === "button" ? !enabled.has(field) : cards.showButton });
  }
  function move(field: CardField, step: number) {
    const index = cards.fields.indexOf(field);
    const next = index + step;
    if (index < 0 || next < 0 || next >= cards.fields.length) return;
    const fields = [...cards.fields];
    const [item] = fields.splice(index, 1);
    fields.splice(next, 0, item);
    onChange({ ...cards, fields });
  }
  return (
    <div className="grid gap-4 border-t border-line pt-4">
      <div>
        <h3 className="font-semibold">{label("Card layout", "कार्ड लेआउट")}</h3>
        <p className="mt-1 text-sm text-muted">{label("These settings belong only to this section.", "यी सेटिङ यही खण्डका लागि मात्र हुन्।")}</p>
      </div>
      <div className="grid gap-3 md:grid-cols-3">
        <label className="grid gap-1 text-sm"><span className="text-muted">{label("Desktop columns", "डेस्कटप स्तम्भ")}</span><select className={input} value={cards.columnsDesktop} onChange={(event) => onChange({ ...cards, columnsDesktop: Number(event.target.value) })}>{[1, 2, 3, 4, 5, 6].map((count) => <option key={count} value={count}>{count}</option>)}</select></label>
        <label className="grid gap-1 text-sm"><span className="text-muted">{label("Tablet columns", "ट्याब्लेट स्तम्भ")}</span><select className={input} value={cards.columnsTablet} onChange={(event) => onChange({ ...cards, columnsTablet: Number(event.target.value) })}>{[1, 2, 3, 4].map((count) => <option key={count} value={count}>{count}</option>)}</select></label>
        <label className="grid gap-1 text-sm"><span className="text-muted">{label("Mobile columns", "मोबाइल स्तम्भ")}</span><select className={input} value={cards.columnsMobile} onChange={(event) => { const columnsMobile = Number(event.target.value); onChange({ ...cards, columnsMobile, mobileLayout: columnsMobile === 1 ? "one" : "two" }); }}>{[1, 2].map((count) => <option key={count} value={count}>{count}</option>)}</select></label>
        <label className="grid gap-1 text-sm"><span className="text-muted">{label("Card style", "कार्ड शैली")}</span><select className={input} value={cards.style} onChange={(event) => onChange({ ...cards, style: event.target.value as CardLayout["style"] })}><option value="glass">Glass</option><option value="solid">Solid</option><option value="outline">Outline</option></select></label>
        <label className="grid gap-1 text-sm"><span className="text-muted">{label("Background", "पृष्ठभूमि")}</span><input className={input} value={cards.background} placeholder="#122422" onChange={(event) => onChange({ ...cards, background: event.target.value })} /></label>
        <label className="grid gap-1 text-sm"><span className="text-muted">{label("Border color", "किनारा रङ")}</span><input className={input} value={cards.border} placeholder="#23423d" onChange={(event) => onChange({ ...cards, border: event.target.value })} /></label>
        <label className="grid gap-1 text-sm"><span className="text-muted">{label("Corner radius", "कुना")}</span><select className={input} value={cards.radius} onChange={(event) => onChange({ ...cards, radius: event.target.value })}>{["0.75rem", "1.15rem", "1.5rem"].map((item) => <option key={item}>{item}</option>)}</select></label>
        <label className="grid gap-1 text-sm"><span className="text-muted">{label("Shadow", "छाया")}</span><select className={input} value={cards.shadow} onChange={(event) => onChange({ ...cards, shadow: event.target.value as CardLayout["shadow"] })}><option value="none">None</option><option value="soft">Soft</option><option value="strong">Strong</option></select></label>
        <label className="grid gap-1 text-sm"><span className="text-muted">{label("Gap", "दूरी")}</span><select className={input} value={cards.gap} onChange={(event) => onChange({ ...cards, gap: event.target.value })}>{["0.75rem", "1rem", "1.25rem", "1.5rem"].map((item) => <option key={item}>{item}</option>)}</select></label>
        <label className="grid gap-1 text-sm"><span className="text-muted">{label("Padding", "प्याडिङ")}</span><select className={input} value={cards.padding} onChange={(event) => onChange({ ...cards, padding: event.target.value })}>{["0.75rem", "1rem", "1.25rem"].map((item) => <option key={item}>{item}</option>)}</select></label>
        <label className="grid gap-1 text-sm"><span className="text-muted">{label("Image display", "तस्बिर प्रदर्शन")}</span><select className={input} value={cards.imageMode} onChange={(event) => onChange({ ...cards, imageMode: event.target.value as CardLayout["imageMode"] })}><option value="smart">{label("Smart auto", "स्वतः")}</option><option value="blur">{label("Blurred background", "धुंधली पृष्ठभूमि")}</option><option value="cover">{label("Cover crop", "कभर क्रप")}</option><option value="contain">{label("Contain", "पूरा देखाउने")}</option><option value="center">{label("Center + solid background", "बीचमा, ठोस पृष्ठभूमि")}</option></select></label>
        <label className="grid gap-1 text-sm"><span className="text-muted">{label("Image ratio", "तस्बिर अनुपात")}</span><select className={input} value={cards.imageRatio} onChange={(event) => onChange({ ...cards, imageRatio: event.target.value as CardLayout["imageRatio"] })}><option value="16/10">16:10</option><option value="3/2">3:2</option><option value="4/3">4:3</option><option value="1/1">1:1</option></select></label>
        <label className="grid gap-1 text-sm"><span className="text-muted">{label("Desktop image height", "डेस्कटप तस्बिर उचाइ")}</span><input className={input} type="number" min={0} max={480} value={cards.imageHeightDesktop} onChange={(event) => onChange({ ...cards, imageHeightDesktop: Number(event.target.value) })} /></label>
        <label className="grid gap-1 text-sm"><span className="text-muted">{label("Mobile image height", "मोबाइल तस्बिर उचाइ")}</span><input className={input} type="number" min={0} max={360} value={cards.imageHeightMobile} onChange={(event) => onChange({ ...cards, imageHeightMobile: Number(event.target.value) })} /></label>
        <label className="grid gap-1 text-sm"><span className="text-muted">{label("Background blur", "पृष्ठभूमि धुंधला")} {cards.imageBlur}</span><input type="range" min={0} max={40} value={cards.imageBlur} onChange={(event) => onChange({ ...cards, imageBlur: Number(event.target.value) })} /></label>
        <label className="grid gap-1 text-sm"><span className="text-muted">{label("Background darkening", "पृष्ठभूमि अँध्यारो")} {cards.imageDim}</span><input type="range" min={0} max={70} value={cards.imageDim} onChange={(event) => onChange({ ...cards, imageDim: Number(event.target.value) })} /></label>
        <label className="grid gap-1 text-sm"><span className="text-muted">{label("Foreground fit", "अग्रभूमि फिट")}</span><select className={input} value={cards.imageFit} onChange={(event) => onChange({ ...cards, imageFit: event.target.value === "cover" ? "cover" : "contain" })}><option value="contain">Contain</option><option value="cover">Cover</option></select></label>
        <label className="grid gap-1 text-sm"><span className="text-muted">{label("Image position", "तस्बिरको स्थान")}</span><select className={input} value={cards.imagePosition} onChange={(event) => onChange({ ...cards, imagePosition: event.target.value })}>{["center", "top", "bottom", "left", "right", "center top"].map((item) => <option key={item}>{item}</option>)}</select></label>
        <label className="grid gap-1 text-sm"><span className="text-muted">{label("Image radius", "तस्बिर कुना")}</span><select className={input} value={cards.imageRadius} onChange={(event) => onChange({ ...cards, imageRadius: event.target.value })}><option value="0">0</option><option value="0.75rem">0.75rem</option><option value="1.15rem">1.15rem</option></select></label>
        <label className="grid gap-1 text-sm"><span className="text-muted">{label("Price size", "मूल्य आकार")}</span><select className={input} value={cards.priceSize} onChange={(event) => onChange({ ...cards, priceSize: event.target.value })}><option value="">{label("Site default", "साइट पूर्वनिर्धारित")}</option>{["1rem", "1.125rem", "1.2rem", "1.35rem"].map((item) => <option key={item}>{item}</option>)}</select></label>
        <label className="grid gap-1 text-sm"><span className="text-muted">{label("Price color", "मूल्य रङ")}</span><input className={input} value={cards.priceColor} placeholder="#8ee0d2" onChange={(event) => onChange({ ...cards, priceColor: event.target.value })} /></label>
        <label className="grid gap-1 text-sm"><span className="text-muted">{label("Button label, English", "बटन, अङ्ग्रेजी")}</span><input className={input} value={cards.buttonLabelEn} placeholder="View details" onChange={(event) => onChange({ ...cards, buttonLabelEn: event.target.value })} /></label>
        <label className="grid gap-1 text-sm"><span className="text-muted">{label("Button label, Nepali", "बटन, नेपाली")}</span><input className={input} value={cards.buttonLabelNe} onChange={(event) => onChange({ ...cards, buttonLabelNe: event.target.value })} /></label>
        <label className="grid gap-1 text-sm"><span className="text-muted">{label("Button color", "बटन रङ")}</span><input className={input} value={cards.buttonColor} placeholder="#8ee0d2" onChange={(event) => onChange({ ...cards, buttonColor: event.target.value })} /></label>
        <label className="grid gap-1 text-sm"><span className="text-muted">{label("Button style", "बटन शैली")}</span><select className={input} value={cards.buttonStyle} onChange={(event) => onChange({ ...cards, buttonStyle: event.target.value as CardLayout["buttonStyle"] })}><option value="text">Text</option><option value="solid">Solid</option><option value="outline">Outline</option></select></label>
      </div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={cards.showRentPeriod} onChange={(event) => onChange({ ...cards, showRentPeriod: event.target.checked })} />{label("Show the rent period from the listing", "सूचीको भाडा अवधि देखाउनुहोस्")}</label>
      <div className="grid gap-2">
        <p className="text-sm font-medium">{label("Visible information and order", "देखिने जानकारी र क्रम")}</p>
        {CARD_FIELDS.map((field) => (
          <div key={field} className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={enabled.has(field)} onChange={() => toggle(field)} />
            <span className="flex-1">{label(NAMES[field][0], NAMES[field][1])}</span>
            <button type="button" className="text-xs" onClick={() => move(field, -1)}>↑</button>
            <button type="button" className="text-xs" onClick={() => move(field, 1)}>↓</button>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {([
          ["/brand/orient-landscape.png", "Landscape"],
          ["/brand/orient-portrait.png", "Portrait"],
          ["/brand/orient-square.png", "Square"],
          ["", "Missing"],
        ] as const).map(([src, name]) => (
          <div key={name} className="overflow-hidden rounded-xl border border-line">
            <PropertyImage src={src || null} alt={name} ratio={cards.imageRatio} mode={cards.imageMode} heightDesktop={0} heightMobile={0} blur={cards.imageBlur} dim={cards.imageDim} fit={cards.imageFit} position={cards.imagePosition} />
            <p className="px-2 py-1 text-xs text-muted">{name}</p>
          </div>
        ))}
      </div>
      <div className="flex gap-2 text-xs">
        {(["desktop", "tablet", "mobile"] as const).map((item) => <button key={item} type="button" className={`rounded-full px-3 py-1 ${band === item ? "bg-chip" : "text-muted"}`} onClick={() => setBand(item)}>{item}</button>)}
        <button type="button" className="ml-auto text-muted" onClick={() => onChange(defaultCardLayout())}>{label("Reset card", "कार्ड रिसेट")}</button>
      </div>
      <div className="overflow-hidden rounded-2xl border border-line p-3" style={{ maxWidth: band === "mobile" ? 390 : band === "tablet" ? 768 : "100%" }}>
        {samples.length === 0 ? <p className="text-sm text-muted">{label("No approved listings to preview yet.", "पूर्वावलोकनका लागि स्वीकृत सूची छैन।")}</p> : (
          <PropertyGrid items={samples.slice(0, 6)} cards={cards} locale={locale} month={locale === "en" ? "/ month" : "/ महिना"} beds={locale === "en" ? "{count} bed" : "{count} शयनकक्ष"} baths={locale === "en" ? "{count} bath" : "{count} बाथरूम"} parking={locale === "en" ? "Parking" : "पार्किङ"} rentLabel={locale === "en" ? "Rent" : "भाडा"} saleLabel={locale === "en" ? "Sale" : "बिक्री"} viewLabel={locale === "en" ? "View details" : "विवरण हेर्नुहोस्"} verifiedLabel={locale === "en" ? "Verified" : "जाँचिएको"} signedIn previewBand={band} />
        )}
      </div>
    </div>
  );
}
