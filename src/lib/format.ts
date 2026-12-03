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

const NEPALI_DIGITS = "०१२३४५६७८९";
const MONTHS_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_NE = ["जनवरी", "फेब्रुअरी", "मार्च", "अप्रिल", "मे", "जुन", "जुलाई", "अगस्ट", "सेप्टेम्बर", "अक्टोबर", "नोभेम्बर", "डिसेम्बर"];

function localDigits(value: string, locale: string) {
  if (locale === "en") return value;
  return value.replace(/\d/g, (digit) => NEPALI_DIGITS[Number(digit)] || digit);
}

function groupAmount(amount: number) {
  const rounded = Math.round(amount);
  const sign = rounded < 0 ? "-" : "";
  const text = String(Math.abs(rounded));
  if (text.length <= 3) return `${sign}${text}`;
  const tail = text.slice(-3);
  let head = text.slice(0, -3);
  const parts: string[] = [];
  while (head.length > 2) {
    parts.unshift(head.slice(-2));
    head = head.slice(0, -2);
  }
  if (head) parts.unshift(head);
  return `${sign}${parts.join(",")},${tail}`;
}

export function formatMoney(amount: number, currency = "NPR", locale = "ne") {
  const grouped = localDigits(groupAmount(Number(amount) || 0), locale);
  if (currency === "NPR") return locale === "en" ? `NPR ${grouped}` : `नेरू ${grouped}`;
  return `${currency} ${grouped}`;
}

export function formatDate(value: string | Date | null | undefined, locale = "ne", timeZone = "Asia/Kathmandu") {
  if (!value) return "";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "";
  const parts = new Intl.DateTimeFormat("en-US", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(date);
  const pick = (type: string) => parts.find((part) => part.type === type)?.value || "";
  const year = pick("year");
  const month = Number(pick("month"));
  const day = Number(pick("day"));
  if (!year || !month || !day) return "";
  if (locale === "en") return `${day} ${MONTHS_EN[month - 1]} ${year}`;
  return `${localDigits(year, "ne")} ${MONTHS_NE[month - 1]} ${localDigits(String(day), "ne")}`;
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
