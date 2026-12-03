export type CopyLocale = "en" | "ne";

export function detectCopyLocale(text: string, fallback: CopyLocale = "ne"): CopyLocale {
  const devanagari = text.match(/\p{Script=Devanagari}/gu)?.length ?? 0;
  const latin = text.match(/[A-Za-z]/g)?.length ?? 0;
  if (devanagari > latin) return "ne";
  if (latin > devanagari) return "en";
  return fallback;
}

export function localizedCopy(locale: string, original: string | null | undefined, english: string | null | undefined, nepali: string | null | undefined) {
  const chosen = locale === "en" ? english : nepali;
  const fallback = (original || "").trim();
  return (chosen || "").trim() || fallback;
}

export function sourceCopy(source: CopyLocale, original: string, translated: string | null) {
  return {
    en: source === "en" ? original : translated,
    ne: source === "ne" ? original : translated,
  };
}

export function translationConfigured() {
  return process.env.TRANSLATION_PROVIDER === "google" && Boolean(process.env.TRANSLATION_API_KEY);
}

export async function translateText(text: string, from: CopyLocale, to: CopyLocale) {
  const value = text.trim();
  if (!value || from === to) return value || null;
  if (!translationConfigured()) return null;
  const response = await fetch(`https://translation.googleapis.com/language/translate/v2?key=${encodeURIComponent(process.env.TRANSLATION_API_KEY || "")}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ q: value, source: from, target: to, format: "text" }),
  });
  if (!response.ok) return null;
  const body = await response.json().catch(() => null) as { data?: { translations?: { translatedText?: string }[] } } | null;
  const translated = body?.data?.translations?.[0]?.translatedText?.trim();
  return translated || null;
}
