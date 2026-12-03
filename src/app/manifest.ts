import type { MetadataRoute } from "next";
import { getAllSettings } from "@/server/settings";
import { readPwa } from "@/server/pwa";

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const settings = await getAllSettings();
  const pwa = readPwa(settings.pwa_config);
  const theme = /^#[0-9a-fA-F]{6}$/.test(settings.theme_primary || "") ? settings.theme_primary : "#0f5c56";
  const custom = pwa.icon ? [{ src: pwa.icon, sizes: "512x512", type: "image/png", purpose: "any" as const }] : [];
  return {
    name: pwa.name,
    short_name: pwa.name.slice(0, 12),
    description: pwa.description,
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f7f4ef",
    theme_color: theme,
    icons: [
      ...custom,
      { src: "/icons/192", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/512", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
