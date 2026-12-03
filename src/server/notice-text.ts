import { dictionaries } from "@/i18n/dictionaries";
import { translate } from "@/i18n/translate";

type Hit = { key: string; vars: Record<string, string> };

const patterns = (["en", "ne"] as const).flatMap((lang) =>
  Object.entries(dictionaries[lang])
    .filter(([key, template]) => key.startsWith("notify.") && template)
    .map(([key, template]) => ({ key, ...compile(template) })),
);

export function presentNotice(row: { title: string; body: string; titleKey?: string | null; bodyKey?: string | null; vars?: string | null }, locale: string) {
  const stored = parseVars(row.vars);
  if (row.titleKey) {
    return {
      title: translate(locale, row.titleKey, stored),
      body: row.bodyKey ? translate(locale, row.bodyKey, stored) : row.body,
    };
  }
  const titleHit = matchOne(row.title);
  const bodyKey = titleHit?.key.endsWith(".title") ? titleHit.key.replace(/\.title$/, ".body") : "";
  const bodyHit = bodyKey ? matchKey(row.body, bodyKey) : matchOne(row.body);
  const vars = { ...(bodyHit?.vars || {}), ...(titleHit?.vars || {}) };
  return {
    title: titleHit ? translate(locale, titleHit.key, vars) : row.title,
    body: bodyHit ? translate(locale, bodyHit.key, vars) : row.body,
  };
}

function parseVars(raw?: string | null) {
  if (!raw) return {};
  try {
    const value = JSON.parse(raw) as Record<string, unknown>;
    const vars: Record<string, string | number> = {};
    for (const [key, item] of Object.entries(value || {})) {
      if (typeof item === "string" || typeof item === "number") vars[key] = item;
    }
    return vars;
  } catch {
    return {};
  }
}

function matchOne(text: string): Hit | null {
  const hits = patterns.flatMap((pattern) => {
    const vars = read(pattern, text);
    return vars ? [{ key: pattern.key, vars }] : [];
  });
  const keys = [...new Set(hits.map((hit) => hit.key))];
  if (keys.length !== 1) return null;
  return hits[0];
}

function matchKey(text: string, key: string): Hit | null {
  for (const pattern of patterns) {
    if (pattern.key !== key) continue;
    const vars = read(pattern, text);
    if (vars) return { key, vars };
  }
  return null;
}

function read(pattern: { names: string[]; regex: RegExp }, text: string) {
  const found = pattern.regex.exec(text);
  if (!found) return null;
  const vars: Record<string, string> = {};
  pattern.names.forEach((name, index) => { vars[name] = found[index + 1] || ""; });
  return vars;
}

function compile(template: string) {
  const names: string[] = [];
  const source = template.split(/\{(\w+)\}/).map((part, index) => {
    if (index % 2 === 1) {
      names.push(part);
      return "([\\s\\S]+?)";
    }
    return part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }).join("");
  return { names, regex: new RegExp(`^${source}$`) };
}
