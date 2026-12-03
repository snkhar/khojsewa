"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ImageSizeHint } from "@/components/field-hints";
import { useI18n } from "@/components/providers";
import { APPEARANCE_DEFAULTS, PRESETS, THEME_COLORS, heroConfig, heroOverlay, type ThemePreset } from "@/lib/theme";

const TEXT_FIELDS = [
  ["hero_title_en", "Heading, English", "शीर्षक, अङ्ग्रेजी"],
  ["hero_title_ne", "Heading, Nepali", "शीर्षक, नेपाली"],
  ["hero_subtitle_en", "Subheading, English", "उपशीर्षक, अङ्ग्रेजी"],
  ["hero_subtitle_ne", "Subheading, Nepali", "उपशीर्षक, नेपाली"],
  ["hero_search_label_en", "Search button, English", "खोज बटन, अङ्ग्रेजी"],
  ["hero_search_label_ne", "Search button, Nepali", "खोज बटन, नेपाली"],
] as const;

const TOGGLES = [
  ["hero_show_brand", "Brand label", "ब्रान्ड"],
  ["hero_show_heading", "Heading", "शीर्षक"],
  ["hero_show_subheading", "Subheading", "उपशीर्षक"],
  ["hero_show_search", "Search", "खोज"],
] as const;

export function WebsiteBuilder({ initial, media, embedded = false }: { initial: Record<string, string>; media: string[]; embedded?: boolean }) {
  const { locale } = useI18n();
  const router = useRouter();
  const ne = locale !== "en";
  const [values, setValues] = useState(initial);
  const [library, setLibrary] = useState(media);
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const hero = useMemo(() => heroConfig(values), [values]);
  const label = (en: string, np: string) => (ne ? np : en);
  const set = (key: string, value: string) => setValues((current) => ({ ...current, [key]: value, ...(key.startsWith("theme_") && key !== "theme_preset" ? { theme_preset: "custom" } : {}) }));

  function applyPreset(preset: ThemePreset) {
    setValues((current) => ({ ...current, ...PRESETS[preset], theme_preset: preset }));
  }

  async function save() {
    setPending(true);
    setMessage("");
    const response = await fetch("/api/admin/appearance", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    const body = await response.json().catch(() => ({}));
    setPending(false);
    if (!response.ok) {
      setMessage(body.error || "Could not save");
      return;
    }
    setMessage(label("Saved. The public site uses this appearance.", "सुरक्षित भयो। सार्वजनिक साइटले यही रूप प्रयोग गर्छ।"));
    router.refresh();
  }

  async function upload(file: File) {
    const form = new FormData();
    form.set("file", file);
    setPending(true);
    const response = await fetch("/api/admin/media", { method: "POST", body: form });
    const body = await response.json().catch(() => ({}));
    setPending(false);
    if (!response.ok || !body.url) {
      setMessage(body.error || "Upload failed");
      return;
    }
    set("hero_image", body.url);
    const items = Array.isArray(body.items) ? body.items.map((item: string | { url?: string }) => (typeof item === "string" ? item : item.url || "")).filter(Boolean) : [];
    setLibrary(items.length ? items : [body.url, ...library]);
  }

  return (
    <div className="grid min-w-0 gap-6">
      <div className="grid gap-6">
        <section className="ks-card p-5">
          <h2 className="text-xl font-semibold">{label("Theme", "थिम")}</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {(["midnight", "light", "emerald"] as const).map((preset) => (
              <button key={preset} type="button" className={`rounded-full border px-3 py-1.5 text-sm ${values.theme_preset === preset ? "border-brand bg-brand text-on-brand" : "border-line"}`} onClick={() => applyPreset(preset)}>
                {preset === "midnight" ? "Midnight Future" : preset === "light" ? "Premium Light" : "Nepal Emerald"}
              </button>
            ))}
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {THEME_COLORS.map(([key, en, np]) => (
              <label key={key} className="grid gap-1 text-sm">
                <span className="text-muted">{label(en, np)}</span>
                <span className="flex items-center gap-2">
                  <input type="color" value={values[key] || APPEARANCE_DEFAULTS[key]} onChange={(event) => set(key, event.target.value)} className="h-10 w-12 cursor-pointer rounded border border-line bg-transparent" />
                  <input value={values[key] || ""} onChange={(event) => set(key, event.target.value)} className="w-full rounded-xl border border-line bg-bg px-3 py-2 uppercase" spellCheck={false} />
                </span>
              </label>
            ))}
          </div>
        </section>

        <section className="ks-card p-5">
          <h2 className="text-xl font-semibold">{label("Hero background", "हीरो पृष्ठभूमि")}</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {TEXT_FIELDS.map(([key, en, np]) => (
              <label key={key} className="grid gap-1 text-sm sm:col-span-2">
                <span className="text-muted">{label(en, np)}</span>
                <input value={values[key] || ""} onChange={(event) => set(key, event.target.value)} className="rounded-xl border border-line bg-bg px-3 py-2" />
              </label>
            ))}
            <label className="grid gap-1 text-sm">
              <span className="text-muted">{label("Image position", "तस्बिरको स्थान")}</span>
              <select value={values.hero_position} onChange={(event) => set("hero_position", event.target.value)} className="rounded-xl border border-line bg-bg px-3 py-2">
                {["center", "top", "bottom", "left", "right", "center top"].map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
            <label className="grid gap-1 text-sm">
              <span className="text-muted">{label("Image size", "तस्बिरको आकार")}</span>
              <select value={values.hero_size} onChange={(event) => set("hero_size", event.target.value)} className="rounded-xl border border-line bg-bg px-3 py-2">
                <option value="cover">cover</option>
                <option value="contain">contain</option>
              </select>
            </label>
            <label className="grid gap-1 text-sm">
              <span className="text-muted">{label("Overlay gradient", "ओभरले ग्रेडियन्ट")}</span>
              <select value={values.hero_gradient} onChange={(event) => set("hero_gradient", event.target.value)} className="rounded-xl border border-line bg-bg px-3 py-2">
                {["none", "dusk", "teal", "emerald"].map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
            <label className="grid gap-1 text-sm">
              <span className="text-muted">{label("Overlay color", "ओभरले रङ")}</span>
              <span className="flex items-center gap-2">
                <input type="color" value={values.hero_overlay_color || "#071311"} onChange={(event) => set("hero_overlay_color", event.target.value)} className="h-10 w-12 rounded border border-line bg-transparent" />
                <input value={values.hero_overlay_color || ""} onChange={(event) => set("hero_overlay_color", event.target.value)} className="w-full rounded-xl border border-line bg-bg px-3 py-2 uppercase" />
              </span>
            </label>
            <label className="grid gap-1 text-sm">
              <span className="text-muted">{label("Hero height", "हीरो उचाइ")}</span>
              <select value={values.hero_height} onChange={(event) => set("hero_height", event.target.value)} className="rounded-xl border border-line bg-bg px-3 py-2">
                <option value="compact">{label("Compact", "छोटो")}</option>
                <option value="standard">{label("Standard", "सामान्य")}</option>
                <option value="cinematic">{label("Cinematic", "सिनेमैटिक")}</option>
              </select>
            </label>
            <label className="grid gap-1 text-sm">
              <span className="text-muted">{label("Text alignment", "पाठको पङ्क्ति")}</span>
              <select value={values.hero_align} onChange={(event) => set("hero_align", event.target.value)} className="rounded-xl border border-line bg-bg px-3 py-2">
                <option value="left">{label("Left", "बायाँ")}</option>
                <option value="center">{label("Center", "बीच")}</option>
              </select>
            </label>
            <label className="grid gap-1 text-sm">
              <span className="text-muted">{label("Image opacity", "तस्बिरको पारदर्शिता")} {values.hero_image_opacity}</span>
              <input type="range" min="0" max="100" value={values.hero_image_opacity || "100"} onChange={(event) => set("hero_image_opacity", event.target.value)} />
            </label>
            <label className="grid gap-1 text-sm">
              <span className="text-muted">{label("Overlay opacity", "ओभरलेको पारदर्शिता")} {values.hero_overlay_opacity}</span>
              <input type="range" min="0" max="100" value={values.hero_overlay_opacity || "48"} onChange={(event) => set("hero_overlay_opacity", event.target.value)} />
            </label>
            <label className="grid gap-1 text-sm">
              <span className="text-muted">{label("Background blur", "पृष्ठभूमि धुंधला")} {values.hero_blur}px</span>
              <input type="range" min="0" max="12" value={values.hero_blur || "0"} onChange={(event) => set("hero_blur", event.target.value)} />
            </label>
          </div>
          <div className="mt-4 flex flex-wrap gap-3">
            {TOGGLES.map(([key, en, np]) => (
              <label key={key} className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={values[key] !== "0"} onChange={(event) => set(key, event.target.checked ? "1" : "0")} />
                {label(en, np)}
              </label>
            ))}
          </div>
          <div className="mt-4 grid justify-items-start gap-1">
            <label className="inline-flex cursor-pointer rounded-full border border-line px-4 py-2 text-sm">
              {label("Upload background", "पृष्ठभूमि अपलोड")}
              <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="sr-only" onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) upload(file);
                event.target.value = "";
              }} />
            </label>
            <ImageSizeHint size="1600×700" />
          </div>
          <p className="mt-4 text-sm font-medium">{label("Media library", "मिडिया पुस्तकालय")}</p>
          <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4">
            {library.map((url) => (
              <button key={url} type="button" className={`overflow-hidden rounded-xl border ${values.hero_image === url ? "border-brand" : "border-line"}`} onClick={() => set("hero_image", url)}>
                <img src={url} alt="" className="h-20 w-full object-cover" />
              </button>
            ))}
          </div>
        </section>
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" disabled={pending} onClick={save} className="rounded-full bg-brand px-5 py-2.5 text-sm font-medium text-on-brand disabled:opacity-60">
            {label("Save appearance", "रूप सुरक्षित गर्नुहोस्")}
          </button>
          {message && <p className="text-sm text-muted">{message}</p>}
        </div>
      </div>

      {!embedded && <aside className="min-w-0">
        <p className="mb-2 text-sm font-medium">{label("Preview before saving", "सुरक्षित गर्नुअघि पूर्वावलोकन")}</p>
        <div className="relative isolate flex min-h-80 items-end overflow-hidden rounded-3xl border border-line">
          <div
            className="absolute inset-0 bg-no-repeat"
            style={{
              backgroundImage: `url(${hero.image})`,
              backgroundPosition: hero.position,
              backgroundSize: hero.size,
              opacity: hero.imageOpacity,
              filter: hero.blur ? `blur(${hero.blur}px)` : undefined,
            }}
          />
          <div className="absolute inset-0" style={{ background: heroOverlay(hero) }} />
          <div className={`relative z-10 p-5 text-white ${hero.align === "center" ? "w-full text-center" : ""}`}>
            {hero.showBrand && <p className="text-[10px] tracking-[0.35em] text-white/80">{label("KHOJSEWA", "KHOJSEWA")}</p>}
            {hero.showHeading && <p className="mt-2 text-2xl font-semibold leading-tight">{values[ne ? "hero_title_ne" : "hero_title_en"]}</p>}
            {hero.showSubheading && <p className="mt-2 text-sm text-white/80">{values[ne ? "hero_subtitle_ne" : "hero_subtitle_en"]}</p>}
            {hero.showSearch && <p className="mt-3 inline-flex rounded-full bg-white/15 px-3 py-1 text-xs">{values[ne ? "hero_search_label_ne" : "hero_search_label_en"] || label("Search", "खोज्नुहोस्")}</p>}
          </div>
        </div>
      </aside>}
    </div>
  );
}
