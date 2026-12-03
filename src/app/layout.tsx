import type { Metadata } from "next";
import { Hind, Mukta, Noto_Sans_Devanagari, Noto_Serif_Devanagari, Outfit } from "next/font/google";
import { cookies } from "next/headers";
import "./globals.css";
import { AppProviders } from "@/components/providers";
import { dictionaries } from "@/i18n/dictionaries";
import { getI18n } from "@/server/current-user";
import { publishedSeo } from "@/server/seo";
import { siteUrl } from "@/lib/site-url";

const sans = Noto_Sans_Devanagari({ subsets: ["devanagari", "latin"], weight: ["400", "500", "600", "700"], variable: "--font-sans", display: "swap" });
const serif = Noto_Serif_Devanagari({ subsets: ["devanagari", "latin"], weight: ["400", "600", "700"], variable: "--font-serif", display: "swap" });
const mukta = Mukta({ subsets: ["devanagari", "latin"], weight: ["400", "500", "600", "700"], variable: "--font-mukta", display: "swap" });
const hind = Hind({ subsets: ["devanagari", "latin"], weight: ["400", "500", "600", "700"], variable: "--font-hind", display: "swap" });
const outfit = Outfit({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-outfit", display: "swap" });

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { settings, locale } = await getI18n();
  const seo = await publishedSeo();
  const title = (locale === "en" ? seo.titleEn : seo.titleNe) || settings.platformName;
  const description = (locale === "en" ? seo.descriptionEn : seo.descriptionNe) || settings.metaDescription;
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: title, template: `%s · ${seo.titleSuffix || settings.platformName}` },
    description,
    verification: seo.verification ? { google: seo.verification } : undefined,
    icons: settings.favicon ? { icon: settings.favicon, apple: settings.favicon } : undefined,
    appleWebApp: settings.pwa.enabled ? { capable: true, title: settings.pwa.name, statusBarStyle: "default" } : undefined,
    applicationName: settings.pwa.name,
    openGraph: {
      siteName: settings.platformName,
      locale: locale === "en" ? "en_US" : "ne_NP",
      title,
      description,
    },
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { locale, messages, settings, user } = await getI18n();
  const visitorLight = (await cookies()).get("theme")?.value === "light";
  return (
    <html lang={locale === "en" ? "en" : "ne"} className={`${sans.variable} ${serif.variable} ${mukta.variable} ${hind.variable} ${outfit.variable} ${visitorLight ? "visitor-light" : ""}`} suppressHydrationWarning>
      <body className="min-h-screen antialiased" suppressHydrationWarning>
        <style dangerouslySetInnerHTML={{ __html: `${settings.themeCss}${settings.layoutCss}` }} />
        <AppProviders
          locale={locale}
          messages={messages}
          fallback={dictionaries.en}
          platformName={settings.platformName}
          currency={settings.currency}
          timezone={settings.timezone}
          enabledLocales={settings.enabledLocales}
        >
          <div data-user={user ? "1" : "0"} className="min-h-screen">
            {children}
          </div>
        </AppProviders>
      </body>
    </html>
  );
}
