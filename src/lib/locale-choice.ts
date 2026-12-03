export function chooseLocale(cookie: string | null | undefined, requested: string | null | undefined, enabled: string[] = ["ne", "en"], fallback = "ne") {
  const allowed = enabled.filter(Boolean);
  const base = allowed.includes(fallback) ? fallback : allowed[0] || "ne";
  if (cookie && allowed.includes(cookie)) return cookie;
  if (requested && allowed.includes(requested)) return requested;
  return base;
}
