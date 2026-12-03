export function formatMessage(template: string, vars?: Record<string, string | number>) {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (_, key) => (vars[key] != null ? String(vars[key]) : `{${key}}`));
}

export function placeName(locale: string, item?: { name: string; nameNe: string } | null) {
  if (!item) return "";
  return locale === "en" ? item.name : item.nameNe || item.name;
}

export function categoryName(locale: string, item?: { nameEn: string; nameNe: string } | null) {
  if (!item) return "";
  return locale === "en" ? item.nameEn : item.nameNe || item.nameEn;
}

export function formatMoney(amount: number, currency = "NPR", locale = "ne") {
  try {
    return new Intl.NumberFormat(locale === "en" ? "en-NP" : "ne-NP", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${currency} ${Math.round(amount).toLocaleString()}`;
  }
}

export function formatDate(value: string | Date | null | undefined, locale = "ne", timeZone = "Asia/Kathmandu") {
  if (!value) return "";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "ne-NP", {
    dateStyle: "medium",
    timeZone,
  }).format(date);
}

export function initials(name: string) {
  const parts = name.trim().split(/\s+/).slice(0, 2);
  const letters = parts.map((part) => part[0]).join("");
  return (letters || name.slice(0, 2) || "KS").toUpperCase();
}

export function asNumber(value: { toString(): string } | number | null | undefined) {
  if (value == null) return 0;
  return Number(value);
}

export function excerpt(text: string, length = 160) {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= length) return clean;
  return `${clean.slice(0, length).trim()}…`;
}
