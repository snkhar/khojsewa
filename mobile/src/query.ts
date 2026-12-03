export type ListingKind = "" | "RENT" | "SALE" | "BUSINESS";
export type PropertySort = "" | "newest" | "price_asc" | "price_desc" | "oldest" | "updated" | "featured" | "published";
export type Furnished = "" | "FURNISHED" | "SEMI_FURNISHED" | "UNFURNISHED";

export type PropertyQuery = {
  q?: string;
  listingType?: "RENT" | "SALE" | "";
  category?: string;
  cityId?: string;
  provinceId?: string;
  min?: string;
  max?: string;
  beds?: string;
  furnished?: Furnished;
  parking?: boolean;
  featured?: boolean;
  sort?: PropertySort;
  page?: number;
};

const priceSorts = new Set(["price_asc", "price_desc"]);

function assign(params: URLSearchParams, key: string, value: string | undefined) {
  const text = value?.trim();
  if (text) params.set(key, text);
}

export function propertyListPath(query: PropertyQuery) {
  const params = new URLSearchParams();
  assign(params, "q", query.q);
  if (query.listingType === "RENT" || query.listingType === "SALE") params.set("listingType", query.listingType);
  assign(params, "category", query.category);
  assign(params, "cityId", query.cityId);
  assign(params, "provinceId", query.provinceId);
  assign(params, "min", query.min);
  assign(params, "max", query.max);
  assign(params, "beds", query.beds);
  if (query.furnished) params.set("furnished", query.furnished);
  if (query.parking) params.set("parking", "1");
  if (query.featured) params.set("featured", "1");
  const sort = query.sort && query.sort !== "newest" ? query.sort : "";
  if (sort && !(priceSorts.has(sort) && query.listingType !== "RENT" && query.listingType !== "SALE")) params.set("sort", sort);
  if (query.page && query.page > 1) params.set("page", String(query.page));
  const text = params.toString();
  return text ? `/api/properties?${text}` : "/api/properties";
}

export function businessListPath(query: { q?: string; category?: string; cityId?: string; provinceId?: string; featured?: boolean; sort?: string; page?: number }) {
  const params = new URLSearchParams();
  assign(params, "q", query.q);
  assign(params, "category", query.category);
  assign(params, "cityId", query.cityId);
  assign(params, "provinceId", query.provinceId);
  if (query.featured) params.set("featured", "1");
  if (query.sort === "popular" || query.sort === "featured") params.set("sort", query.sort);
  if (query.page && query.page > 1) params.set("page", String(query.page));
  const text = params.toString();
  return text ? `/api/businesses?${text}` : "/api/businesses";
}

export function suggestPath(q: string) {
  return `/api/search/suggest?q=${encodeURIComponent(q.trim().slice(0, 80))}`;
}

export function activeFilters(query: PropertyQuery) {
  const keys: string[] = [];
  if (query.q?.trim()) keys.push("q");
  if (query.category) keys.push("category");
  if (query.cityId) keys.push("city");
  if (query.provinceId) keys.push("province");
  if (query.min?.trim()) keys.push("min");
  if (query.max?.trim()) keys.push("max");
  if (query.beds?.trim()) keys.push("beds");
  if (query.furnished) keys.push("furnished");
  if (query.parking) keys.push("parking");
  if (query.featured) keys.push("featured");
  if (query.sort && query.sort !== "newest") keys.push("sort");
  return keys;
}

export function mediaUrl(url: string | null | undefined, base: string) {
  if (!url) return "";
  if (/^https?:\/\//i.test(url)) return url;
  const origin = base.replace(/\/$/, "");
  return `${origin}${url.startsWith("/") ? url : `/${url}`}`;
}

export function resetToken(value: string) {
  const match = value.trim().match(/[a-f0-9]{64}/i);
  return match ? match[0].toLowerCase() : value.trim();
}
