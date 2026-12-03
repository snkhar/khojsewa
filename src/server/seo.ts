import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import { requirePermission } from "@/server/access";
import { audit } from "@/server/audit";
import { livePropertyWhere } from "@/server/listing-term";
import type { SessionUser } from "@/lib/types";
import type { Metadata } from "next";

export type PageSeo = {
  titleEn: string;
  titleNe: string;
  descriptionEn: string;
  descriptionNe: string;
  canonical: string;
  noindex: boolean;
  ogTitleEn: string;
  ogTitleNe: string;
  ogDescriptionEn: string;
  ogDescriptionNe: string;
  image: string;
};

export type SeoConfig = {
  titleSuffix: string;
  titleEn: string;
  titleNe: string;
  descriptionEn: string;
  descriptionNe: string;
  ogTitleEn: string;
  ogTitleNe: string;
  ogDescriptionEn: string;
  ogDescriptionNe: string;
  shareImage: string;
  canonicalDomain: string;
  orgName: string;
  orgLogo: string;
  orgUrl: string;
  orgPhone: string;
  orgEmail: string;
  altFallbackEn: string;
  altFallbackNe: string;
  propertyTitleEn: string;
  propertyTitleNe: string;
  propertyDescriptionEn: string;
  propertyDescriptionNe: string;
  verification: string;
  searchConsoleProperty: string;
  indexHome: boolean;
  indexListings: boolean;
  indexProperties: boolean;
  indexCategories: boolean;
  indexLocations: boolean;
  indexBusinesses: boolean;
  indexOffers: boolean;
  noindexFilters: boolean;
  noindexPrivate: boolean;
  schemaOrganization: boolean;
  schemaWebsite: boolean;
  schemaBreadcrumb: boolean;
  schemaListing: boolean;
  extraDisallow: string[];
  pages: Record<string, PageSeo>;
};

const PAGE_KEYS = ["home", "rent", "buy", "properties", "businesses", "offers", "promote-business", "request-video"] as const;

export function emptyPage(): PageSeo {
  return { titleEn: "", titleNe: "", descriptionEn: "", descriptionNe: "", canonical: "", noindex: false, ogTitleEn: "", ogTitleNe: "", ogDescriptionEn: "", ogDescriptionNe: "", image: "" };
}

export function defaultSeo(): SeoConfig {
  return {
    titleSuffix: "KhojSewa",
    titleEn: "",
    titleNe: "",
    descriptionEn: "",
    descriptionNe: "",
    ogTitleEn: "",
    ogTitleNe: "",
    ogDescriptionEn: "",
    ogDescriptionNe: "",
    shareImage: "",
    canonicalDomain: "",
    orgName: "KhojSewa",
    orgLogo: "",
    orgUrl: "",
    orgPhone: "",
    orgEmail: "",
    altFallbackEn: "Property photo",
    altFallbackNe: "सम्पत्तिको तस्बिर",
    propertyTitleEn: "{{property_title}} | {{location}} | {{site}}",
    propertyTitleNe: "{{property_title}} | {{location}} | {{site}}",
    propertyDescriptionEn: "Explore {{property_title}} for {{purpose}} in {{location}}. View details, photos and pricing on {{site}}.",
    propertyDescriptionNe: "{{location}} मा {{purpose}} का लागि {{property_title}} हेर्नुहोस्। विवरण, तस्बिर र मूल्य {{site}} मा छ।",
    verification: "",
    searchConsoleProperty: "",
    indexHome: true,
    indexListings: true,
    indexProperties: true,
    indexCategories: true,
    indexLocations: true,
    indexBusinesses: true,
    indexOffers: true,
    noindexFilters: true,
    noindexPrivate: true,
    schemaOrganization: true,
    schemaWebsite: true,
    schemaBreadcrumb: true,
    schemaListing: true,
    extraDisallow: [],
    pages: {},
  };
}

export function plainText(value: unknown, max: number) {
  return String(value ?? "").replace(/<[^>]*>/g, "").replace(/[<>]/g, "").trim().slice(0, max);
}

export function safeImage(value: string) {
  if (!value) return "";
  if (value.startsWith("/uploads/") || value.startsWith("/brand/")) return value.slice(0, 300);
  if (/^https:\/\/[^\s<>]+$/.test(value)) return value.slice(0, 300);
  return "";
}

export function validateCanonical(value: string) {
  if (!value) return "";
  if (value.startsWith("/") && /^\/[a-zA-Z0-9/_?=&%.-]*$/.test(value)) return value.slice(0, 300);
  if (/^https:\/\/[a-zA-Z0-9.-]+(?::\d+)?(\/[^\s<>]*)?$/.test(value)) return value.slice(0, 300);
  throw new AppError(422, "Canonical URL must be a site path or an https address", "VALIDATION");
}

export function validateDisallow(rules: unknown) {
  if (!Array.isArray(rules)) return [];
  const clean = rules.map((rule) => plainText(rule, 80)).filter(Boolean);
  for (const rule of clean) {
    if (rule === "/" || !/^\/[a-zA-Z0-9/_-]*$/.test(rule)) throw new AppError(422, "A robots rule would block the public site or is invalid", "VALIDATION");
  }
  return clean.slice(0, 20);
}

function bool(value: unknown, fallback: boolean) {
  return typeof value === "boolean" ? value : fallback;
}

export function normalizeSeo(raw: unknown): SeoConfig {
  const base = defaultSeo();
  const input = raw && typeof raw === "object" ? raw as Record<string, unknown> : {};
  const pages: Record<string, PageSeo> = {};
  const sourcePages = input.pages && typeof input.pages === "object" ? input.pages as Record<string, unknown> : {};
  for (const [key, value] of Object.entries(sourcePages)) {
    if (!/^[a-z0-9:-]{1,80}$/.test(key) || !value || typeof value !== "object") continue;
    const page = value as Record<string, unknown>;
    pages[key] = {
      titleEn: plainText(page.titleEn, 180),
      titleNe: plainText(page.titleNe, 180),
      descriptionEn: plainText(page.descriptionEn, 320),
      descriptionNe: plainText(page.descriptionNe, 320),
      canonical: validateCanonical(plainText(page.canonical, 300)),
      noindex: page.noindex === true,
      ogTitleEn: plainText(page.ogTitleEn, 180),
      ogTitleNe: plainText(page.ogTitleNe, 180),
      ogDescriptionEn: plainText(page.ogDescriptionEn, 320),
      ogDescriptionNe: plainText(page.ogDescriptionNe, 320),
      image: safeImage(plainText(page.image, 300)),
    };
  }
  const verification = plainText(input.verification, 120);
  if (verification && !/^[A-Za-z0-9_-]+$/.test(verification)) throw new AppError(422, "Google verification code is invalid", "VALIDATION");
  const domain = plainText(input.canonicalDomain, 200);
  if (domain && !/^https:\/\/[a-zA-Z0-9.-]+(?::\d+)?$/.test(domain)) throw new AppError(422, "Canonical domain must start with https://", "VALIDATION");
  return {
    ...base,
    titleSuffix: plainText(input.titleSuffix, 60) || base.titleSuffix,
    titleEn: plainText(input.titleEn, 180),
    titleNe: plainText(input.titleNe, 180),
    descriptionEn: plainText(input.descriptionEn, 320),
    descriptionNe: plainText(input.descriptionNe, 320),
    ogTitleEn: plainText(input.ogTitleEn, 180),
    ogTitleNe: plainText(input.ogTitleNe, 180),
    ogDescriptionEn: plainText(input.ogDescriptionEn, 320),
    ogDescriptionNe: plainText(input.ogDescriptionNe, 320),
    shareImage: safeImage(plainText(input.shareImage, 300)),
    canonicalDomain: domain,
    orgName: plainText(input.orgName, 80) || base.orgName,
    orgLogo: safeImage(plainText(input.orgLogo, 300)),
    orgUrl: plainText(input.orgUrl, 200),
    orgPhone: plainText(input.orgPhone, 30),
    orgEmail: plainText(input.orgEmail, 120),
    altFallbackEn: plainText(input.altFallbackEn, 80) || base.altFallbackEn,
    altFallbackNe: plainText(input.altFallbackNe, 80) || base.altFallbackNe,
    propertyTitleEn: plainText(input.propertyTitleEn, 180) || base.propertyTitleEn,
    propertyTitleNe: plainText(input.propertyTitleNe, 180) || base.propertyTitleNe,
    propertyDescriptionEn: plainText(input.propertyDescriptionEn, 320) || base.propertyDescriptionEn,
    propertyDescriptionNe: plainText(input.propertyDescriptionNe, 320) || base.propertyDescriptionNe,
    verification,
    searchConsoleProperty: domainLike(plainText(input.searchConsoleProperty, 200)),
    indexHome: bool(input.indexHome, true),
    indexListings: bool(input.indexListings, true),
    indexProperties: bool(input.indexProperties, true),
    indexCategories: bool(input.indexCategories, true),
    indexLocations: bool(input.indexLocations, true),
    indexBusinesses: bool(input.indexBusinesses, true),
    indexOffers: bool(input.indexOffers, true),
    noindexFilters: bool(input.noindexFilters, true),
    noindexPrivate: bool(input.noindexPrivate, true),
    schemaOrganization: bool(input.schemaOrganization, true),
    schemaWebsite: bool(input.schemaWebsite, true),
    schemaBreadcrumb: bool(input.schemaBreadcrumb, true),
    schemaListing: bool(input.schemaListing, true),
    extraDisallow: validateDisallow(input.extraDisallow),
    pages,
  };
}

function domainLike(value: string) {
  if (!value) return "";
  if (!/^https:\/\/[a-zA-Z0-9.-]+(?::\d+)?\/?$/.test(value)) throw new AppError(422, "Search Console property must be an https address", "VALIDATION");
  return value.replace(/\/$/, "");
}

async function readKind(kind: "published" | "draft" | "previous") {
  const row = await prisma.seoSetting.findUnique({ where: { kind } });
  if (!row) return null;
  try {
    return normalizeSeo(JSON.parse(row.config));
  } catch {
    return null;
  }
}

export async function publishedSeo() {
  return (await readKind("published")) || defaultSeo();
}

export async function draftSeo() {
  return (await readKind("draft")) || (await readKind("published")) || defaultSeo();
}

async function writeKind(kind: string, config: SeoConfig) {
  const clean = normalizeSeo(config);
  await prisma.seoSetting.upsert({
    where: { kind },
    update: { config: JSON.stringify(clean) },
    create: { kind, config: JSON.stringify(clean) },
  });
  return clean;
}

export async function saveSeoDraft(actor: SessionUser, raw: unknown) {
  requirePermission(actor, "settings.manage");
  const saved = await writeKind("draft", normalizeSeo(raw));
  await audit(actor.id, "seo.draft", "seo_settings", "draft");
  return saved;
}

export async function publishSeo(actor: SessionUser) {
  requirePermission(actor, "settings.manage");
  const draft = await draftSeo();
  const current = await readKind("published");
  if (current) await writeKind("previous", current);
  const saved = await writeKind("published", draft);
  await prisma.seoSetting.deleteMany({ where: { kind: "draft" } });
  await audit(actor.id, "seo.publish", "seo_settings", "published");
  return saved;
}

export async function restoreSeo(actor: SessionUser) {
  requirePermission(actor, "settings.manage");
  const previous = await readKind("previous");
  if (!previous) throw new AppError(404, "There is no previous SEO publication", "NOT_FOUND");
  const current = await readKind("published");
  if (current) await writeKind("previous", current);
  await writeKind("published", previous);
  await audit(actor.id, "seo.restore", "seo_settings", "published");
  return previous;
}

export function fillSeoTemplate(template: string, vars: Record<string, string>) {
  const rendered = template.replace(/\{\{\s*([a-z0-9_]+)\s*\}\}/gi, (_match, name: string) => vars[name] ?? "");
  if (rendered.includes("{{")) return "";
  return rendered.replace(/\s+/g, " ").replace(/\s+\|/g, " |").replace(/\|\s+\|/g, "|").replace(/^\s*\|\s*|\s*\|\s*$/g, "").trim();
}

export function siteOrigin(config: SeoConfig) {
  if (config.canonicalDomain && !/localhost|127\.0\.0\.1/.test(config.canonicalDomain)) return config.canonicalDomain.replace(/\/$/, "");
  return (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
}

export function absoluteUrl(origin: string, value: string) {
  if (!value) return "";
  if (value.startsWith("http")) return value;
  return `${origin}${value.startsWith("/") ? value : `/${value}`}`;
}

const FILTER_KEYS = ["q", "min", "max", "beds", "baths", "furnished", "parking", "featured", "images", "fresh", "sort", "page", "lat", "lng", "view", "area", "provinceId", "districtId"];

export function lowValueQuery(params: Record<string, string | undefined>, noindexFilters = true) {
  if (!noindexFilters) return false;
  return FILTER_KEYS.some((key) => {
    const value = params[key];
    if (!value) return false;
    if (key === "page") return Number(value) > 1;
    return true;
  });
}

export async function publicMetadata(input: { key: string; locale: string; fallbackTitle: string; fallbackDescription?: string; path: string; noindex?: boolean; image?: string }): Promise<Metadata> {
  const config = await publishedSeo();
  const page = config.pages[input.key];
  const lang = input.locale === "en" ? "en" : "ne";
  const customTitle = page ? (lang === "en" ? page.titleEn : page.titleNe) : "";
  const customDescription = page ? (lang === "en" ? page.descriptionEn : page.descriptionNe) : "";
  const globalTitle = lang === "en" ? config.titleEn : config.titleNe;
  const globalDescription = lang === "en" ? config.descriptionEn : config.descriptionNe;
  const title = customTitle || input.fallbackTitle || globalTitle;
  const description = customDescription || input.fallbackDescription || globalDescription;
  const origin = siteOrigin(config);
  const canonical = page?.canonical ? (page.canonical.startsWith("http") ? page.canonical : `${origin}${page.canonical}`) : `${origin}${input.path}`;
  const image = absoluteUrl(origin, page?.image || input.image || config.shareImage);
  const noindex = input.noindex || page?.noindex === true;
  return {
    title: input.key === "home" ? { absolute: title } : title,
    description: description || undefined,
    alternates: { canonical },
    robots: noindex ? { index: false, follow: false } : { index: true, follow: true },
    openGraph: {
      title: (page && (lang === "en" ? page.ogTitleEn : page.ogTitleNe)) || title,
      description: (page && (lang === "en" ? page.ogDescriptionEn : page.ogDescriptionNe)) || description || undefined,
      url: canonical,
      images: image ? [{ url: image }] : undefined,
    },
  };
}

export async function propertySeoMetadata(property: { id: string; slug: string; title: string; description: string; live: boolean; listingType: string; price: number; currency: string; coverUrl: string | null; areaName: string | null; city: { name: string; nameNe: string } | null; category: { nameEn: string; nameNe: string } }, locale: string): Promise<Metadata> {
  const config = await publishedSeo();
  const custom = await prisma.propertySeo.findUnique({ where: { propertyId: property.id } });
  const lang = locale === "en" ? "en" : "ne";
  const location = [property.areaName, lang === "en" ? property.city?.name : property.city?.nameNe || property.city?.name].filter(Boolean).join(", ");
  const purpose = property.listingType === "RENT" ? (lang === "en" ? "rent" : "भाडा") : (lang === "en" ? "sale" : "बिक्री");
  const vars = {
    property_title: property.title,
    location,
    purpose,
    category: lang === "en" ? property.category.nameEn : property.category.nameNe,
    site: config.titleSuffix || "KhojSewa",
    price: String(property.price),
  };
  const customTitle = custom ? (lang === "en" ? custom.titleEn : custom.titleNe) : "";
  const customDescription = custom ? (lang === "en" ? custom.descriptionEn : custom.descriptionNe) : "";
  const templateTitle = fillSeoTemplate(lang === "en" ? config.propertyTitleEn : config.propertyTitleNe, vars);
  const templateDescription = fillSeoTemplate(lang === "en" ? config.propertyDescriptionEn : config.propertyDescriptionNe, vars);
  const title = customTitle || templateTitle || property.title;
  const description = (customDescription || templateDescription || property.description).replace(/\s+/g, " ").slice(0, 180);
  const origin = siteOrigin(config);
  const canonical = custom?.canonical ? (custom.canonical.startsWith("http") ? custom.canonical : `${origin}${custom.canonical}`) : `${origin}/property/${property.slug}`;
  const image = absoluteUrl(origin, property.coverUrl || config.shareImage);
  const noindex = !property.live || !config.indexProperties || custom?.noindex === true;
  return {
    title,
    description,
    alternates: { canonical },
    robots: noindex ? { index: false, follow: false } : { index: true, follow: true },
    openGraph: { title, description, url: canonical, siteName: config.orgName || config.titleSuffix, images: image ? [{ url: image }] : undefined },
    twitter: image ? { card: "summary_large_image", title, description, images: [image] } : { card: "summary", title, description },
  };
}

export function breadcrumbJson(items: { name: string; url: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({ "@type": "ListItem", position: index + 1, name: item.name, item: item.url })),
  };
}

export function websiteJson(config: SeoConfig, origin: string) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: config.orgName || config.titleSuffix,
    url: origin,
  };
}

export function organizationJson(config: SeoConfig, origin: string) {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: config.orgName || config.titleSuffix,
    url: config.orgUrl || origin,
    logo: config.orgLogo ? absoluteUrl(origin, config.orgLogo) : undefined,
    email: config.orgEmail || undefined,
    telephone: config.orgPhone || undefined,
  };
}

export async function seoHealth() {
  const config = await publishedSeo();
  const live = await livePropertyWhere();
  const [properties, thin, duplicateGroups] = await Promise.all([
    prisma.property.count({ where: live }),
    prisma.property.count({ where: { ...live, description: { equals: "" } } }),
    prisma.property.groupBy({ by: ["title"], where: live, _count: { title: true } }),
  ]);
  const duplicates = duplicateGroups.filter((row) => row._count.title > 1).length;
  const checks = [
    { id: "description", level: config.descriptionEn || config.descriptionNe ? "pass" : "warn", href: "/admin/settings/seo?tab=global" },
    { id: "domain", level: !config.canonicalDomain || /^https:\/\//.test(config.canonicalDomain) ? "pass" : "warn", href: "/admin/settings/seo?tab=global" },
    { id: "sitemap", level: "pass", href: "/sitemap.xml" },
    { id: "robots", level: "pass", href: "/robots.txt" },
    { id: "properties", level: properties > 0 ? "pass" : "warn", href: "/admin/settings/seo?tab=pages&type=property" },
    { id: "thin", level: thin > 0 ? "warn" : "pass", href: "/admin/settings/seo?tab=pages&type=property" },
    { id: "duplicates", level: duplicates > 0 ? "warn" : "pass", href: "/admin/settings/seo?tab=pages&type=property" },
    { id: "console", level: config.verification ? "warn" : "info", href: "/admin/settings/seo?tab=console" },
  ];
  return { properties, thin, duplicates, checks, verificationSaved: Boolean(config.verification), connected: false };
}

export async function seoPageList(query: { type?: string; q?: string; page?: string }) {
  const page = Math.max(1, Number(query.page) || 1);
  const take = 20;
  const q = (query.q || "").trim().toLowerCase();
  const type = query.type || "all";
  if (type === "property") {
    const where = { deletedAt: null, ...(q ? { OR: [{ title: { contains: q } }, { slug: { contains: q } }] } : {}) };
    const [rows, total] = await Promise.all([
      prisma.property.findMany({ where, select: { id: true, slug: true, title: true, status: true, updatedAt: true, expiresAt: true, seo: true }, orderBy: { updatedAt: "desc" }, skip: (page - 1) * take, take }),
      prisma.property.count({ where }),
    ]);
    return { page, pages: Math.max(1, Math.ceil(total / take)), items: rows.map((row) => ({ id: row.id, type: "property", title: row.title, url: `/property/${row.slug}`, status: row.status, updatedAt: row.updatedAt, custom: Boolean(row.seo), noindex: row.seo?.noindex || row.status !== "APPROVED" })) };
  }
  const staticItems = PAGE_KEYS.map((key) => ({ id: key, type: "page", title: key, url: key === "home" ? "/" : `/${key}`, status: "public", updatedAt: null as Date | null, custom: false, noindex: false }));
  const filtered = staticItems.filter((item) => !q || item.title.includes(q) || item.url.includes(q));
  return { page: 1, pages: 1, items: type === "page" || type === "all" ? filtered : [] };
}

export async function savePropertySeo(actor: SessionUser, id: string, raw: Record<string, unknown>) {
  requirePermission(actor, "settings.manage");
  const property = await prisma.property.findFirst({ where: { id, deletedAt: null }, select: { id: true } });
  if (!property) throw new AppError(404, "Property not found", "NOT_FOUND");
  const data = {
    titleEn: plainText(raw.titleEn, 180) || null,
    titleNe: plainText(raw.titleNe, 180) || null,
    descriptionEn: plainText(raw.descriptionEn, 320) || null,
    descriptionNe: plainText(raw.descriptionNe, 320) || null,
    canonical: validateCanonical(plainText(raw.canonical, 300)) || null,
    noindex: raw.noindex === true,
  };
  await prisma.propertySeo.upsert({ where: { propertyId: id }, update: data, create: { propertyId: id, ...data } });
  await audit(actor.id, "seo.property", "property", id);
  return data;
}

export async function resetPropertySeo(actor: SessionUser, id: string) {
  requirePermission(actor, "settings.manage");
  await prisma.propertySeo.deleteMany({ where: { propertyId: id } });
  await audit(actor.id, "seo.property.reset", "property", id);
  return { ok: true };
}

export { PAGE_KEYS };
