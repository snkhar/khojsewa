"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useI18n } from "@/components/providers";
import { LogoutButton } from "@/components/listing-actions";
import { UserAvatar } from "@/components/user-avatar";
import { NoticeBell } from "@/components/notice-bell";

type Item = { href: string; label: string; count?: number; group?: string };

export function UserDashFrame({
  title,
  logo,
  homeLabel,
  items,
  profile,
  year,
  children,
}: {
  title: string;
  logo?: string | null;
  homeLabel: string;
  items: Item[];
  profile: { name: string; email: string; avatarUrl: string | null; statusLabel: string; href: string };
  year: number;
  children: React.ReactNode;
}) {
  const { t, locale } = useI18n();
  const pathname = usePathname();
  const search = useSearchParams();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [closed, setClosed] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setCollapsed(window.localStorage.getItem("ks-user-nav") === "collapsed");
  }, []);
  useEffect(() => setOpen(false), [pathname, search]);

  function toggleCollapse() {
    setCollapsed((value) => {
      window.localStorage.setItem("ks-user-nav", value ? "open" : "collapsed");
      return !value;
    });
  }

  async function setLocale(next: string) {
    await fetch("/api/locale", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ locale: next }) });
    router.refresh();
  }

  function toggleTheme() {
    const light = !document.documentElement.classList.contains("visitor-light");
    document.documentElement.classList.toggle("visitor-light", light);
    document.cookie = `theme=${light ? "light" : "site"}; Path=/; Max-Age=31536000; SameSite=Lax`;
  }

  function isActive(href: string) {
    const url = new URL(href, "http://local");
    const path = url.pathname;
    const bucket = url.searchParams.get("bucket");
    if (bucket) return pathname === path && search.get("bucket") === bucket;
    if (path === "/dashboard") return pathname === "/dashboard";
    if (path === "/dashboard/properties/new") return pathname === path;
    if (path === "/dashboard/inquiries") {
      const box = url.searchParams.get("box") || "sent";
      return pathname === path && (search.get("box") || "sent") === box;
    }
    if (path === "/dashboard/properties") {
      return (pathname === path && !search.get("bucket")) || (pathname.startsWith("/dashboard/properties/") && pathname !== "/dashboard/properties/new");
    }
    return pathname === path || pathname.startsWith(`${path}/`);
  }

  const width = collapsed ? "lg:w-[84px]" : "lg:w-72";
  return (
    <div className="min-h-screen lg:flex">
      {open && <button type="button" className="fixed inset-0 z-30 bg-black/50 lg:hidden" aria-label={t("nav.menu")} onClick={() => setOpen(false)} />}
      <aside className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col overflow-y-auto border-r border-line bg-surface p-3 transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${width} ${open ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="mb-3 flex items-center justify-between gap-2">
          <Link href="/" className="flex min-w-0 items-center gap-2 px-1 font-semibold">
            {logo ? <img src={logo} alt="" className="h-9 w-auto max-w-28 object-contain" /> : <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#14b8a6] text-sm text-[#04221c]">K</span>}
            {!collapsed && <span className="truncate">{title}</span>}
          </Link>
          <button type="button" className="hidden h-8 w-8 place-items-center rounded-lg border border-line text-sm lg:grid" aria-label={t("nav.menu")} onClick={toggleCollapse}>{collapsed ? "›" : "‹"}</button>
        </div>
        <Link href="/" className="mb-3 flex items-center gap-2 rounded-xl bg-chip px-3 py-2 text-sm font-medium text-ink">
          <NavIcon name="home" />
          {!collapsed && <span>{homeLabel}</span>}
        </Link>
        <div className={`mb-4 flex items-center gap-3 rounded-2xl border border-line px-2 py-2 ${collapsed ? "justify-center" : ""}`}>
          <UserAvatar name={profile.name} url={profile.avatarUrl} size={collapsed ? 36 : 44} />
          {!collapsed && (
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{profile.name}</p>
              <p className="truncate text-xs text-muted">{profile.email}</p>
              <p className="mt-1 text-xs text-ok">{profile.statusLabel}</p>
            </div>
          )}
        </div>
        <nav className="grid gap-0.5">
          {items.map((item, index) => {
            const showGroup = Boolean(item.group) && item.group !== items[index - 1]?.group;
            const hidden = Boolean(item.group) && closed[item.group || ""];
            return (
              <div key={item.href}>
                {showGroup && !collapsed && (
                  <button type="button" className="mt-3 flex w-full items-center justify-between px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-muted" onClick={() => setClosed((value) => ({ ...value, [item.group || ""]: !value[item.group || ""] }))}>
                    {item.group}
                    <span>{closed[item.group || ""] ? "+" : "–"}</span>
                  </button>
                )}
                {!hidden && (
                  <Link href={item.href} title={item.label} className={`flex items-center gap-2 rounded-xl px-3 py-2 text-sm ${isActive(item.href) ? "bg-[#14b8a6] text-[#04221c]" : "text-ink hover:bg-chip"}`}>
                    <NavIcon name={iconName(item.href)} />
                    {!collapsed && <span className="min-w-0 flex-1 truncate">{item.label}</span>}
                    {!collapsed && item.count != null && item.count > 0 && <span className={`rounded-full px-1.5 text-xs ${isActive(item.href) ? "bg-[#04221c]/15" : "bg-chip"}`}>{item.count}</span>}
                  </Link>
                )}
              </div>
            );
          })}
        </nav>
        <div className="mt-4"><LogoutButton /></div>
      </aside>
      <div className="min-w-0 flex-1 pb-24 md:pb-0">
        <header className="sticky top-0 z-20 flex items-center gap-2 border-b border-line bg-surface/90 px-3 py-2 backdrop-blur">
          <button type="button" className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-line lg:hidden" aria-label={t("nav.menu")} onClick={() => setOpen(true)}>☰</button>
          <Link href="/" className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-line sm:hidden" aria-label={homeLabel}><NavIcon name="home" /></Link>
          <Link href="/" className="hidden min-w-0 truncate rounded-full border border-line px-3 py-1.5 text-sm sm:inline">{homeLabel}</Link>
          <div className="ml-auto flex items-center gap-1.5">
            <NoticeBell href="/dashboard/notifications" />
            <button type="button" className="grid h-10 w-10 place-items-center rounded-full border border-line" aria-label={t("nav.theme")} onClick={toggleTheme}>◐</button>
            <div className="flex rounded-full border border-line p-1 text-xs">
              <button type="button" className={`rounded-full px-2 py-1 ${locale === "en" ? "bg-brand text-on-brand" : ""}`} onClick={() => setLocale("en")}>EN</button>
              <button type="button" className={`rounded-full px-2 py-1 ${locale === "ne" ? "bg-brand text-on-brand" : ""}`} onClick={() => setLocale("ne")}>NP</button>
            </div>
            <Link href={profile.href} aria-label={profile.name}><UserAvatar name={profile.name} url={profile.avatarUrl} size={36} /></Link>
          </div>
        </header>
        <main className="px-3 py-4 sm:px-5">{children}</main>
        <footer className="border-t border-line px-4 py-4 text-center text-xs text-muted">© {year} {title}</footer>
      </div>
    </div>
  );
}

function iconName(href: string) {
  if (href === "/dashboard") return "grid";
  if (href.includes("/new")) return "plus";
  if (href.includes("bucket=active")) return "check";
  if (href.includes("bucket=pending")) return "clock";
  if (href.includes("bucket=expired")) return "alert";
  if (href.includes("/properties")) return "home";
  if (href.includes("/saved")) return "heart";
  if (href.includes("/inquiries")) return "mail";
  if (href.includes("/notifications")) return "bell";
  if (href.includes("/requests")) return "video";
  if (href.includes("/businesses")) return "store";
  if (href.includes("/promotions")) return "megaphone";
  return "gear";
}

function NavIcon({ name }: { name: string }) {
  const common = "h-4 w-4 shrink-0";
  if (name === "plus") return <svg viewBox="0 0 24 24" className={common} aria-hidden="true"><path fill="currentColor" d="M11 5h2v14h-2zM5 11h14v2H5z" /></svg>;
  if (name === "check") return <svg viewBox="0 0 24 24" className={common} aria-hidden="true"><path fill="currentColor" d="M9.2 16.2 4.8 11.8l1.4-1.4 3 3 8-8 1.4 1.4z" /></svg>;
  if (name === "clock") return <svg viewBox="0 0 24 24" className={common} aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 1 0 .01 20.01A10 10 0 0 0 12 2zm1 11H7v-2h4V6h2v7z" /></svg>;
  if (name === "alert") return <svg viewBox="0 0 24 24" className={common} aria-hidden="true"><path fill="currentColor" d="M12 3 2 20h20L12 3zm1 14h-2v-2h2v2zm0-4h-2V9h2v4z" /></svg>;
  if (name === "heart") return <svg viewBox="0 0 24 24" className={common} aria-hidden="true"><path fill="currentColor" d="M12 20s-7-4.4-7-9a4 4 0 0 1 7-2 4 4 0 0 1 7 2c0 4.6-7 9-7 9z" /></svg>;
  if (name === "bell") return <svg viewBox="0 0 24 24" className={common} aria-hidden="true"><path fill="currentColor" d="M12 22a2.5 2.5 0 0 0 2.4-2h-4.8A2.5 2.5 0 0 0 12 22zm7-6V11a7 7 0 0 0-5-6.7V3a2 2 0 1 0-4 0v1.3A7 7 0 0 0 5 11v5l-2 2v1h18v-1l-2-2z" /></svg>;
  if (name === "mail") return <svg viewBox="0 0 24 24" className={common} aria-hidden="true"><path fill="currentColor" d="M3 6h18v12H3V6zm2 2v.2l7 4.4 7-4.4V8H5zm14 8V10.4l-7 4.4-7-4.4V16h14z" /></svg>;
  if (name === "video") return <svg viewBox="0 0 24 24" className={common} aria-hidden="true"><path fill="currentColor" d="M4 6h11a2 2 0 0 1 2 2v2.2l3-1.8v7.2l-3-1.8V16a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z" /></svg>;
  if (name === "store") return <svg viewBox="0 0 24 24" className={common} aria-hidden="true"><path fill="currentColor" d="M4 9 6 4h12l2 5v2a3 3 0 0 1-2 2.8V20h-5v-4H9v4H6v-6.2A3 3 0 0 1 4 11V9z" /></svg>;
  if (name === "megaphone") return <svg viewBox="0 0 24 24" className={common} aria-hidden="true"><path fill="currentColor" d="M3 10v4h3l6 4V6L6 10H3zm14.5 2a4.5 4.5 0 0 0-1.5-3.4v6.8A4.5 4.5 0 0 0 17.5 12z" /></svg>;
  if (name === "gear") return <svg viewBox="0 0 24 24" className={common} aria-hidden="true"><path fill="currentColor" d="M19.4 13.5a7.7 7.7 0 0 0 .1-3l2-1.2-2-3.4-2.3.6a7.8 7.8 0 0 0-2.6-1.5L14 3h-4l-.6 2.5a7.8 7.8 0 0 0-2.6 1.5L4.5 6.4l-2 3.4L4.5 11a7.7 7.7 0 0 0 0 3l-2 1.2 2 3.4 2.3-.6a7.8 7.8 0 0 0 2.6 1.5L10 21h4l.6-2.5a7.8 7.8 0 0 0 2.6-1.5l2.3.6 2-3.4-2.1-1.2zM12 15.5A3.5 3.5 0 1 1 12 8a3.5 3.5 0 0 1 0 7.5z" /></svg>;
  if (name === "grid") return <svg viewBox="0 0 24 24" className={common} aria-hidden="true"><path fill="currentColor" d="M4 4h7v7H4V4zm9 0h7v7h-7V4zM4 13h7v7H4v-7zm9 0h7v7h-7v-7z" /></svg>;
  return <svg viewBox="0 0 24 24" className={common} aria-hidden="true"><path fill="currentColor" d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1v-9.5z" /></svg>;
}
