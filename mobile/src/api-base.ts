export type ApiBaseInput = {
  configured?: string | null;
  saved?: string | null;
  dev: boolean;
  platform: string;
};

export type ApiBaseResult =
  | { ok: true; base: string }
  | { ok: false; code: "MISSING_PRODUCTION_API" | "INSECURE_PRODUCTION_API" };

function clean(value?: string | null) {
  return value?.trim().replace(/\/$/, "") || "";
}

function parsed(value: string) {
  try {
    const url = new URL(value);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return url;
  } catch {
    return null;
  }
}

function localHost(hostname: string) {
  const host = hostname.replace(/^\[|\]$/g, "").toLowerCase();
  return host === "localhost" || host === "127.0.0.1" || host === "10.0.2.2" || host === "::1";
}

export function resolveApiBase(input: ApiBaseInput): ApiBaseResult {
  const configured = clean(input.configured);
  const saved = clean(input.saved);
  if (!input.dev) {
    const url = configured ? parsed(configured) : null;
    if (!url) return { ok: false, code: "MISSING_PRODUCTION_API" };
    if (url.protocol !== "https:" || localHost(url.hostname)) return { ok: false, code: "INSECURE_PRODUCTION_API" };
    return { ok: true, base: configured };
  }
  const savedUrl = saved ? parsed(saved) : null;
  if (savedUrl) return { ok: true, base: saved };
  const configuredUrl = configured ? parsed(configured) : null;
  if (configuredUrl) return { ok: true, base: configured };
  return { ok: true, base: input.platform === "android" ? "http://10.0.2.2:3000" : "http://localhost:3000" };
}

export function apiConfigMessage(code: "MISSING_PRODUCTION_API" | "INSECURE_PRODUCTION_API", locale: "ne" | "en") {
  if (locale === "en") {
    return code === "MISSING_PRODUCTION_API"
      ? "The production server address is not set. EXPO_PUBLIC_API_URL must be the HTTPS site."
      : "The production server must use HTTPS. A local address is not used.";
  }
  return code === "MISSING_PRODUCTION_API"
    ? "उत्पादन सर्भरको ठेगाना सेट छैन। EXPO_PUBLIC_API_URL मा HTTPS साइट चाहिन्छ।"
    : "उत्पादन सर्भर HTTPS हुनुपर्छ। स्थानीय ठेगाना प्रयोग हुँदैन।";
}
