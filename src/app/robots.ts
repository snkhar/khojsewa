import type { MetadataRoute } from "next";
import { publishedSeo, siteOrigin } from "@/server/seo";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const config = await publishedSeo();
  const origin = siteOrigin(config);
  const disallow = ["/admin", "/dashboard", "/api", "/login", "/register", "/forgot", "/reset", "/offline", ...config.extraDisallow];
  return { rules: { userAgent: "*", allow: "/", disallow }, sitemap: `${origin}/sitemap.xml` };
}
