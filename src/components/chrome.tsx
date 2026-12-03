"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { initials } from "@/lib/format";
import type { FooterColumn, LayoutConfig } from "@/lib/builder-config";
import { useI18n } from "@/components/providers";
import { NoticeBell } from "@/components/notice-bell";
import { UserAvatar } from "@/components/user-avatar";

type HeaderConfig = LayoutConfig["header"];

type FooterConfig = {
  showLogo: boolean;
  logo: string;
  headingEn: string;
  headingNe: string;
  descriptionEn: string;
  descriptionNe: string;
  copyright: string;
  phone: string;
  email: string;
  address: string;
  facebook: string;
  instagram: string;
  youtube: string;
  background: string;
  text: string;
  muted: string;
  columns: FooterColumn[];
};

function MenuIcon({ open }: { open?: boolean }) {
  return open ? (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
      <path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
      <path d="M4 7h16M4 12h16M4 17h16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function SunIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
      <circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" d="M12 3v2.2M12 18.8V21M3 12h2.2M18.8 12H21M5.6 5.6l1.6 1.6M16.8 16.8l1.6 1.6M18.4 5.6l-1.6 1.6M7.2 16.8l-1.6 1.6" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
      <path fill="currentColor" d="M15.5 3.2a8.5 8.5 0 1 0 5.3 14.6A8.2 8.2 0 0 1 15.5 3.2z" />
    </svg>
  );
}

function labelOf(item: { labelEn: string; labelNe: string }, locale: string) {
  return locale === "en" ? item.labelEn || item.labelNe : item.labelNe || item.labelEn;
}

function DockIcon({ kind }: { kind: "home" | "rent" | "buy" | "offers" | "profile" }) {
  const props = { viewBox: "0 0 24 24", className: "h-5 w-5", "aria-hidden": true as const, fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  if (kind === "home") {
    return <svg {...props}><path d="M4 10.5 12 4l8 6.5" /><path d="M6.5 10v9.5h11V10" /><path d="M10 19.5v-5h4v5" /></svg>;
  }
  if (kind === "rent") {
    return <svg {...props}><circle cx="8" cy="15" r="3" /><path d="M10.2 13.2 20 6.2" /><path d="M16.2 7.2 18 9M13.8 8.8l1.8 1.8" /></svg>;
  }
  if (kind === "buy") {
    return <svg {...props}><path d="M4.5 8h15l-1.2 11h-12.6L4.5 8z" /><path d="M8.5 8V6.8A3.5 3.5 0 0 1 12 3.3a3.5 3.5 0 0 1 3.5 3.5V8" /></svg>;
  }
  if (kind === "offers") {
    return <svg {...props}><path d="M12.5 4.2 20 11.7a1.6 1.6 0 0 1 0 2.3l-5.5 5.5a1.6 1.6 0 0 1-2.3 0L4.7 12V4.2h7.8z" /><circle cx="8.3" cy="8" r="1" fill="currentColor" stroke="none" /></svg>;
  }
  return <svg {...props}><circle cx="12" cy="8" r="3.2" /><path d="M5.5 19.2a6.5 6.5 0 0 1 13 0" /></svg>;
}

export function SiteHeader({ loggedIn, staff, header, initialLight = false, account = null }: { loggedIn: boolean; staff: boolean; header: HeaderConfig; initialLight?: boolean; account?: { name: string; avatarUrl: string | null } | null }) {
  const { t, platformName, locale, enabledLocales } = useI18n();
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [light, setLight] = useState(initialLight);

  async function setLocale(next: string) {
    await fetch("/api/locale", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ locale: next }) });
    router.refresh();
  }

  function toggleTheme() {
    const next = !document.documentElement.classList.contains("visitor-light");
    document.documentElement.classList.toggle("visitor-light", next);
    document.cookie = `theme=${next ? "light" : "site"}; Path=/; Max-Age=31536000; SameSite=Lax`;
    setLight(next);
  }

  const items = header.items.filter((item) => item.visible);
  const background = header.transparent
    ? `color-mix(in srgb, ${header.background || "var(--bg)"} ${header.opacity}%, transparent)`
    : header.background || "var(--bg)";
  const actionClass = header.buttonStyle === "outline" ? "rounded-full border border-line px-2.5 py-1.5 text-sm sm:px-3" : "rounded-full bg-brand px-2.5 py-1.5 text-sm text-on-brand sm:px-3";
  return (
    <>
    <header className={`ks-nav ${header.sticky ? "sticky" : "relative"} top-0 z-40 overflow-x-clip border-b border-white/10 text-ink backdrop-blur-xl`} style={{ background, color: "var(--ink)" }}>
      {header.showContact && (header.contactPhone || header.contactEmail) && (
        <div className="hidden border-b border-white/10 text-xs text-muted sm:block">
          <div className="mx-auto flex max-w-7xl flex-wrap gap-x-4 px-4 py-1.5">
            {header.contactPhone && <span>{header.contactPhone}</span>}
            {header.contactEmail && <span>{header.contactEmail}</span>}
          </div>
        </div>
      )}
      <div className="mx-auto flex max-w-7xl items-center gap-2 px-3 sm:gap-3 sm:px-4" style={{ minHeight: header.height }}>
        <Link href="/" className="flex shrink-0 items-center gap-2 font-semibold tracking-tight">
          {header.logo ? (
            <img src={header.logo} alt="" style={{ height: header.logoSize, width: "auto" }} className="max-w-40 object-contain" />
          ) : (
            <span className="grid place-items-center rounded-xl bg-brand text-sm text-on-brand" style={{ width: header.logoSize, height: header.logoSize }}>{initials(platformName)}</span>
          )}
          {header.showName !== false && <span className="text-lg">{platformName}</span>}
        </Link>
        <nav className="hidden items-center gap-1 lg:flex">
          {items.map((item) => {
            const active = pathname === item.href;
            const home = item.id === "home" || item.href === "/";
            const label = labelOf(item, locale);
            return (
              <Link key={item.id} href={item.href} aria-current={active ? "page" : undefined} aria-label={home ? label : undefined} title={home ? label : undefined} className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm ${active ? "font-medium text-ink" : "text-muted hover:text-ink"}`}>
                {home ? <DockIcon kind="home" /> : label}
              </Link>
            );
          })}
        </nav>
        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          {enabledLocales.includes("en") && enabledLocales.includes("ne") && (
            <div className="flex rounded-full border border-line p-0.5 text-xs font-semibold" role="group" aria-label={t("nav.language")}>
              <button type="button" aria-pressed={locale === "en"} className={`rounded-full px-2 py-1 ${locale === "en" ? "bg-brand text-on-brand" : "text-ink"}`} onClick={() => setLocale("en")}>EN</button>
              <button type="button" aria-pressed={locale === "ne"} className={`rounded-full px-2 py-1 ${locale === "ne" ? "bg-brand text-on-brand" : "text-ink"}`} onClick={() => setLocale("ne")}>NP</button>
            </div>
          )}
          <button type="button" className="grid h-9 w-9 place-items-center rounded-full border border-line text-ink" onClick={toggleTheme} aria-label={light ? t("nav.switchDark") : t("nav.switchLight")} title={light ? t("nav.switchDark") : t("nav.switchLight")}>
            {light ? <MoonIcon /> : <SunIcon />}
          </button>
          {header.showCta !== false && header.ctaEn && (
            <Link href={header.ctaHref || "/dashboard/properties/new"} className="hidden rounded-full border border-brand px-3 py-1.5 text-sm text-brand lg:inline">
              {labelOf({ labelEn: header.ctaEn, labelNe: header.ctaNe }, locale)}
            </Link>
          )}
          {loggedIn && <NoticeBell href={staff ? "/admin/notifications" : "/dashboard/notifications"} />}
          {loggedIn ? (
            <Link href={staff ? "/admin" : "/dashboard/settings"} aria-label={account?.name || t("nav.profile")} className="grid h-9 w-9 place-items-center rounded-full">
              <UserAvatar name={account?.name || platformName} url={account?.avatarUrl} size={36} />
            </Link>
          ) : (
            <>
              <Link href="/login" className={actionClass}>{t("nav.login")}</Link>
            </>
          )}
          <button type="button" className="grid h-9 w-9 place-items-center rounded-full border border-line text-ink lg:hidden" onClick={() => setOpen((value) => !value)} aria-label={t("nav.menu")} aria-expanded={open}>
            <MenuIcon open={open} />
          </button>
        </div>
      </div>
      {open && header.mobileStyle === "sheet" && (
        <button type="button" className="fixed inset-0 z-40 bg-black/50 lg:hidden" onClick={() => setOpen(false)} aria-label={t("nav.menu")} />
      )}
      {open && (
        <nav className={`ks-nav text-ink ${header.mobileStyle === "sheet" ? "fixed inset-y-0 right-0 z-50 grid w-72 content-start gap-1 border-l border-line bg-surface p-4 lg:hidden" : "grid gap-1 border-t border-line px-4 py-3 lg:hidden"}`} style={{ color: "var(--ink)" }}>
          {items.map((item) => {
            const active = pathname === item.href;
            return (
              <Link key={item.id} href={item.href} aria-current={active ? "page" : undefined} onClick={() => setOpen(false)} className="rounded-xl px-3 py-2 text-ink hover:bg-chip">
                {labelOf(item, locale)}
              </Link>
            );
          })}
        </nav>
      )}
    </header>
    </>
  );
}

export function SiteFooter({ categories = [], footer }: { categories?: { slug: string; nameEn: string; nameNe: string; defaultType: string | null }[]; footer: FooterConfig }) {
  const { locale, platformName } = useI18n();
  const heading = locale === "en" ? footer.headingEn : footer.headingNe;
  const description = locale === "en" ? footer.descriptionEn : footer.descriptionNe;
  const year = String(new Date().getFullYear());
  const copyright = footer.copyright.replaceAll("{year}", year).replaceAll("{name}", platformName).replaceAll("{maker}", "").replace(/\s*·\s*$/, "");
  const socials = [footer.facebook, footer.instagram, footer.youtube].filter(Boolean);
  return (
    <footer className="mt-12 border-t border-line" style={{ background: footer.background || "var(--surface)", color: footer.text || undefined }}>
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          {footer.showLogo && footer.logo ? <img src={footer.logo} alt="" className="mb-3 h-10 w-auto" /> : <p className="text-lg font-semibold">{heading || platformName}</p>}
          {description && <p className="mt-2 text-sm leading-6" style={{ color: footer.muted || undefined }}>{description}</p>}
          <div className="mt-3 grid gap-1 text-sm" style={{ color: footer.muted || undefined }}>
            {footer.phone && <p>{footer.phone}</p>}
            {footer.email && <p>{footer.email}</p>}
            {footer.address && <p>{footer.address}</p>}
          </div>
          {socials.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-3 text-sm">
              {footer.facebook && <a href={footer.facebook}>Facebook</a>}
              {footer.instagram && <a href={footer.instagram}>Instagram</a>}
              {footer.youtube && <a href={footer.youtube}>YouTube</a>}
            </div>
          )}
        </div>
        {footer.columns.map((column) => (
          <div key={column.id}>
            <p className="text-sm font-semibold">{locale === "en" ? column.titleEn : column.titleNe}</p>
            <div className="mt-3 grid gap-2 text-sm" style={{ color: footer.muted || undefined }}>
              {column.kind === "categories"
                ? categories.slice(0, 6).map((category) => (
                  <Link key={category.slug} href={category.defaultType === "SALE" ? `/buy?category=${category.slug}` : `/rent?category=${category.slug}`}>
                    {locale === "en" ? category.nameEn : category.nameNe}
                  </Link>
                ))
                : column.links.filter((link) => link.href !== "/register").map((link) => <Link key={link.id} href={link.href}>{labelOf(link, locale)}</Link>)}
            </div>
          </div>
        ))}
      </div>
      <p className="border-t border-line px-4 py-4 text-center text-xs" style={{ color: footer.muted || undefined }}>{copyright}</p>
    </footer>
  );
}

export function MobileDock({ loggedIn, staff = false }: { loggedIn: boolean; staff?: boolean; header: HeaderConfig }) {
  const { t } = useI18n();
  const pathname = usePathname();
  const items: { id: string; href: string; label: string; icon: "home" | "rent" | "buy" | "offers" | "profile" }[] = [
    { id: "rent", href: "/rent", label: t("nav.rent"), icon: "rent" },
    { id: "buy", href: "/buy", label: t("nav.buy"), icon: "buy" },
    { id: "home", href: "/", label: t("nav.home"), icon: "home" },
    { id: "offers", href: "/offers", label: t("nav.offers"), icon: "offers" },
    { id: "profile", href: loggedIn ? (staff ? "/admin" : "/dashboard/settings") : "/login", label: t("nav.profile"), icon: "profile" },
  ];
  return (
    <nav className="ks-nav fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-white/10 bg-[color-mix(in_srgb,var(--bg)_88%,transparent)] px-1 py-1.5 text-ink backdrop-blur-xl md:hidden" style={{ color: "var(--ink)", paddingBottom: "max(0.375rem, env(safe-area-inset-bottom))" }}>
      {items.map((item) => {
        const active = item.href === "/" ? pathname === "/" : pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link key={item.id} href={item.href} aria-current={active ? "page" : undefined} className={`flex min-w-0 flex-col items-center gap-1 rounded-xl px-1 py-1 text-center text-[11px] leading-none ${active ? "font-medium text-brand" : "text-muted"}`}>
            <DockIcon kind={item.icon} />
            <span className="max-w-full truncate">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
