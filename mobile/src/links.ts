export function propertySlugFromUrl(url: string | null | undefined) {
  if (!url) return null;
  const match = url.trim().match(/^khojsewa:\/\/property\/([^/?#]+)/i);
  if (!match?.[1]) return null;
  let slug = match[1];
  try {
    slug = decodeURIComponent(slug);
  } catch {
    // Keep the raw path when the encoding is incomplete.
  }
  const clean = slug.trim();
  if (!clean || clean === "." || clean === "..") return null;
  return clean;
}

export function routeAfterHardwareBack(name: string | null | undefined) {
  if (!name) return "exit" as const;
  if (name === "thread") return "inquiries" as const;
  return "clear" as const;
}
