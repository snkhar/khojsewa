export const THEME_COLORS = [
  ["theme_primary", "Primary", "मुख्य रङ"],
  ["theme_secondary", "Secondary", "दोस्रो रङ"],
  ["theme_accent", "Accent", "एक्सेंट"],
  ["theme_background", "Background", "पृष्ठभूमि"],
  ["theme_surface", "Surface", "सतह"],
  ["theme_card", "Card", "कार्ड"],
  ["theme_text", "Text", "पाठ"],
  ["theme_muted", "Secondary text", "दोस्रो पाठ"],
  ["theme_border", "Border", "सीमा"],
  ["theme_button", "Button", "बटन"],
  ["theme_button_text", "Button text", "बटन पाठ"],
  ["theme_link", "Link", "लिंक"],
  ["theme_sponsored", "Sponsored badge", "प्रायोजित ब्याज"],
  ["theme_sponsored_text", "Sponsored text", "प्रायोजित पाठ"],
] as const;

export type ThemePreset = "midnight" | "light" | "emerald";

const midnight = {
  theme_primary: "#1f8a7b",
  theme_secondary: "#123f3a",
  theme_accent: "#d7a15a",
  theme_background: "#071311",
  theme_surface: "#0e1c1a",
  theme_card: "#122422",
  theme_text: "#f3f7f4",
  theme_muted: "#9aada6",
  theme_border: "#23423d",
  theme_button: "#1f8a7b",
  theme_button_text: "#f4fffc",
  theme_link: "#8ee0d2",
  theme_sponsored: "#d7a15a",
  theme_sponsored_text: "#1c1408",
};

const light = {
  theme_primary: "#0c4f4a",
  theme_secondary: "#14665c",
  theme_accent: "#9a5b32",
  theme_background: "#f4f1eb",
  theme_surface: "#ffffff",
  theme_card: "#ffffff",
  theme_text: "#1c1915",
  theme_muted: "#6b645c",
  theme_border: "#e6dfd4",
  theme_button: "#0c4f4a",
  theme_button_text: "#f4fffc",
  theme_link: "#0c4f4a",
  theme_sponsored: "#9a5b32",
  theme_sponsored_text: "#fff8f3",
};

const emerald = {
  theme_primary: "#1f9d5a",
  theme_secondary: "#0e6b45",
  theme_accent: "#e7c36a",
  theme_background: "#06140f",
  theme_surface: "#0c241c",
  theme_card: "#103026",
  theme_text: "#f2fbf6",
  theme_muted: "#9bb8a8",
  theme_border: "#1d4a38",
  theme_button: "#1f9d5a",
  theme_button_text: "#04140c",
  theme_link: "#8ee0b0",
  theme_sponsored: "#e7c36a",
  theme_sponsored_text: "#1c1404",
};

export const PRESETS: Record<ThemePreset, Record<string, string>> = {
  midnight,
  light,
  emerald,
};

export const APPEARANCE_DEFAULTS: Record<string, string> = {
  theme_preset: "midnight",
  ...midnight,
  hero_image: "/brand/kathmandu-future.jpg",
  hero_position: "center",
  hero_size: "cover",
  hero_image_opacity: "100",
  hero_overlay_opacity: "48",
  hero_overlay_color: "#071311",
  hero_gradient: "dusk",
  hero_blur: "0",
  hero_height: "cinematic",
  hero_align: "left",
  hero_show_brand: "1",
  hero_show_heading: "1",
  hero_show_subheading: "1",
  hero_show_search: "1",
  hero_search_label_en: "Search",
  hero_search_label_ne: "खोज्नुहोस्",
};

const HEX = /^#[0-9a-fA-F]{6}$/;

export function cleanHex(value: string | undefined, fallback: string) {
  const next = (value || "").trim();
  return HEX.test(next) ? next.toLowerCase() : fallback;
}

export function clampNumber(value: string | undefined, fallback: number, min: number, max: number) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(max, Math.max(min, number));
}

export function flag(value: string | undefined, fallback = true) {
  if (value == null || value === "") return fallback;
  return value === "1" || value === "true";
}

export function themeVars(settings: Record<string, string>) {
  const pick = (key: string) => cleanHex(settings[key], APPEARANCE_DEFAULTS[key]);
  return {
    "--brand": pick("theme_primary"),
    "--secondary": pick("theme_secondary"),
    "--accent": pick("theme_accent"),
    "--bg": pick("theme_background"),
    "--surface": pick("theme_surface"),
    "--card": pick("theme_card"),
    "--ink": pick("theme_text"),
    "--muted": pick("theme_muted"),
    "--line": pick("theme_border"),
    "--button": pick("theme_button"),
    "--button-text": pick("theme_button_text"),
    "--on-brand": pick("theme_button_text"),
    "--link": pick("theme_link"),
    "--sponsored": pick("theme_sponsored"),
    "--sponsored-ink": pick("theme_sponsored_text"),
  };
}

function luminance(hex: string) {
  const value = hex.replace("#", "");
  const channel = (index: number) => {
    const piece = Number.parseInt(value.slice(index, index + 2), 16) / 255;
    return piece <= 0.03928 ? piece / 12.92 : ((piece + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(0) + 0.7152 * channel(2) + 0.0722 * channel(4);
}

export function themeCss(settings: Record<string, string>) {
  const vars = themeVars(settings);
  const lightVars = themeVars({ ...APPEARANCE_DEFAULTS, ...PRESETS.light });
  const scheme = luminance(vars["--bg"]) > 0.45 ? "light" : "dark";
  const block = (selector: string, values: Record<string, string>, extra = "") =>
    `${selector}{${extra}${Object.entries(values).map(([key, value]) => `${key}:${value}`).join(";")}}`;
  return `${block(":root", vars, `color-scheme:${scheme};`)}${block("html.visitor-light", lightVars, "color-scheme:light;")}`;
}

export type HeroConfig = {
  image: string;
  position: string;
  size: string;
  imageOpacity: number;
  overlayOpacity: number;
  overlayColor: string;
  gradient: string;
  blur: number;
  height: string;
  align: "left" | "center";
  showBrand: boolean;
  showHeading: boolean;
  showSubheading: boolean;
  showSearch: boolean;
};

const POSITIONS = new Set(["center", "top", "bottom", "left", "right", "center top"]);
const SIZES = new Set(["cover", "contain"]);
const GRADIENTS = new Set(["none", "teal", "dusk", "emerald"]);
const HEIGHTS: Record<string, string> = { compact: "34rem", standard: "38rem", cinematic: "42rem" };

export function heroConfig(settings: Record<string, string>): HeroConfig {
  const image = settings.hero_image || APPEARANCE_DEFAULTS.hero_image;
  const safeImage = /^\/(brand|uploads)\/[a-zA-Z0-9_./-]+$/.test(image) ? image : APPEARANCE_DEFAULTS.hero_image;
  const heightKey = settings.hero_height || "cinematic";
  return {
    image: safeImage,
    position: POSITIONS.has(settings.hero_position) ? settings.hero_position : "center",
    size: SIZES.has(settings.hero_size) ? settings.hero_size : "cover",
    imageOpacity: clampNumber(settings.hero_image_opacity, 100, 0, 100) / 100,
    overlayOpacity: clampNumber(settings.hero_overlay_opacity, 48, 0, 100) / 100,
    overlayColor: cleanHex(settings.hero_overlay_color, "#071311"),
    gradient: GRADIENTS.has(settings.hero_gradient) ? settings.hero_gradient : "dusk",
    blur: clampNumber(settings.hero_blur, 0, 0, 12),
    height: HEIGHTS[heightKey] || HEIGHTS.cinematic,
    align: settings.hero_align === "center" ? "center" : "left",
    showBrand: flag(settings.hero_show_brand),
    showHeading: flag(settings.hero_show_heading),
    showSubheading: flag(settings.hero_show_subheading),
    showSearch: flag(settings.hero_show_search),
  };
}

export function hexToRgba(hex: string, alpha: number) {
  const value = cleanHex(hex, "#071311").slice(1);
  const r = Number.parseInt(value.slice(0, 2), 16);
  const g = Number.parseInt(value.slice(2, 4), 16);
  const b = Number.parseInt(value.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function heroOverlay(hero: HeroConfig) {
  const tint = hexToRgba(hero.overlayColor, hero.overlayOpacity);
  if (hero.gradient === "teal") return `linear-gradient(180deg, rgba(7,19,17,0.2), ${tint})`;
  if (hero.gradient === "emerald") return `linear-gradient(180deg, rgba(6,20,15,0.28), ${tint})`;
  if (hero.gradient === "dusk") return `linear-gradient(100deg, ${tint} 0%, rgba(7,19,17,0.18) 68%)`;
  return tint;
}

export function sanitizeAppearance(input: Record<string, string>) {
  const next: Record<string, string> = {};
  const preset = input.theme_preset;
  if (preset === "midnight" || preset === "light" || preset === "emerald" || preset === "custom") next.theme_preset = preset;
  for (const [key] of THEME_COLORS) {
    if (input[key] != null) next[key] = cleanHex(input[key], APPEARANCE_DEFAULTS[key]);
  }
  if (input.hero_image != null && /^\/(brand|uploads)\/[a-zA-Z0-9_./-]+$/.test(input.hero_image)) next.hero_image = input.hero_image;
  if (input.site_favicon != null) next.site_favicon = /^\/(brand|uploads)\/[a-zA-Z0-9_./-]+$/.test(input.site_favicon) ? input.site_favicon : "";
  if (input.hero_position != null && POSITIONS.has(input.hero_position)) next.hero_position = input.hero_position;
  if (input.hero_size != null && SIZES.has(input.hero_size)) next.hero_size = input.hero_size;
  if (input.hero_gradient != null && GRADIENTS.has(input.hero_gradient)) next.hero_gradient = input.hero_gradient;
  if (input.hero_height != null && HEIGHTS[input.hero_height]) next.hero_height = input.hero_height;
  if (input.hero_align === "left" || input.hero_align === "center") next.hero_align = input.hero_align;
  for (const key of ["hero_image_opacity", "hero_overlay_opacity"]) {
    if (input[key] != null) next[key] = String(clampNumber(input[key], 48, 0, 100));
  }
  if (input.hero_blur != null) next.hero_blur = String(clampNumber(input.hero_blur, 0, 0, 12));
  if (input.hero_overlay_color != null) next.hero_overlay_color = cleanHex(input.hero_overlay_color, "#071311");
  for (const key of ["hero_show_brand", "hero_show_heading", "hero_show_subheading", "hero_show_search"]) {
    if (input[key] != null) next[key] = input[key] === "1" ? "1" : "0";
  }
  for (const key of ["hero_title_en", "hero_title_ne", "hero_subtitle_en", "hero_subtitle_ne", "hero_search_label_en", "hero_search_label_ne"]) {
    if (input[key] != null) next[key] = String(input[key]).trim().slice(0, 240);
  }
  return next;
}
