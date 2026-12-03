import { cookies } from "next/headers";
import { SiteFooter, SiteHeader, MobileDock } from "@/components/chrome";
import { PwaBanner } from "@/components/pwa-banner";
import { getI18n } from "@/server/current-user";
import { listPropertyCategories } from "@/server/catalog";

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const [{ user, settings }, categories, jar] = await Promise.all([getI18n(), listPropertyCategories(), cookies()]);
  const staff = Boolean(user && user.permissions.length > 0);
  const categoryLinks = categories.map((category) => ({ slug: category.slug, nameEn: category.nameEn, nameNe: category.nameNe, defaultType: category.defaultType }));
  return (
    <>
      <a href="#content" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-surface focus:px-3 focus:py-2">
        Skip
      </a>
      <SiteHeader loggedIn={Boolean(user)} staff={staff} account={user ? { name: user.name, avatarUrl: user.avatarUrl } : null} header={settings.layout.header} initialLight={jar.get("theme")?.value === "light"} />
      <div className="pb-[calc(5rem+var(--pwa-banner-space,0px))] md:pb-[var(--pwa-banner-space,0px)]">
        <main id="content">{children}</main>
        <SiteFooter categories={categoryLinks} footer={settings.layout.footer} />
      </div>
      <PwaBanner config={settings.pwa} />
      <MobileDock loggedIn={Boolean(user)} staff={staff} header={settings.layout.header} />
    </>
  );
}
