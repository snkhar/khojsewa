import { dictionaries } from "@/i18n/dictionaries";
import { formatMessage } from "@/lib/format";

export function translate(locale: string, key: string, vars?: Record<string, string | number>, overrides?: Record<string, string>) {
  const lang = locale === "en" ? "en" : "ne";
  const template = overrides?.[key] ?? dictionaries[lang][key] ?? dictionaries.en[key] ?? key;
  return formatMessage(template, vars);
}
