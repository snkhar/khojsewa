"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useI18n } from "@/components/providers";

type Item = { href: string; label: string; count?: number; group: string };

function NavIcon({ href }: { href: string }) {
  const key = href.includes("user") ? "user" : href.includes("report") ? "flag" : href.includes("audit") ? "clock" : href.includes("categor") ? "grid" : href.includes("location") ? "pin" : href.includes("builder") ? "layout" : href.includes("setting") ? "gear" : href.includes("business") ? "shop" : href.includes("promotion") || href.includes("sponsored") || href.includes("ads") ? "star" : href.includes("notification") ? "bell" : href.includes("language") ? "lang" : href.includes("role") ? "key" : href.includes("expiration") ? "clock" : href === "/admin" || href.startsWith("/admin#") ? "home" : "house";
  const paths: Record<string, string> = {
    home: "M4 11.5 12 4l8 7.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1z",
    house: "M4 10.5 12 4l8 6.5V20H4zM9 20v-6h6v6",
    user: "M16.5 19.5v-1.2a3.3 3.3 0 0 0-3.3-3.3H7.8a3.3 3.3 0 0 0-3.3 3.3v1.2M10.5 11.2a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
    flag: "M6 20V4h9l-1.2 3.2H18V14h-4.2L15 17.2H6",
    clock: "M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z",
    grid: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z",
    pin: "M12 21s6-5.2 6-10a6 6 0 1 0-12 0c0 4.8 6 10 6 10zM12 11.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z",
    layout: "M4 5h16v14H4zM4 10h16M10 10v9",
    gear: "M12 15.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4zM12 3.5v2.2M12 18.3V20.5M4.8 7.2l1.8 1.1M17.4 15.7l1.8 1.1M4.8 16.8l1.8-1.1M17.4 8.3l1.8-1.1",
    shop: "M4 9h16l-1.2 10H5.2zM8 9V7a4 4 0 0 1 8 0v2",
    star: "M12 3.5 14.4 9l5.8.5-4.4 3.8 1.4 5.7L12 16.2 6.8 19l1.4-5.7L3.8 9.5 9.6 9z",
    bell: "M6 16h12l-1.2-2.1V10a4.8 4.8 0 0 0-9.6 0v3.9zM10 16a2 2 0 0 0 4 0",
    lang: "M4 6h10M9 6c0 6-3 9-5 10M6.5 10c.8 2 2.4 3.6 4.5 4.6M14 18l3-8 3 8M15.2 15h3.6",
    key: "M14 8a4 4 0 1 0-4 4h2v2h2v2h3v-2.5L14 12.2",
  };
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
      <path d={paths[key]} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

export function AdminShell({ items, name, role, avatarUrl, unread, children }: { items: Item[]; name: string; role: string; avatarUrl?: string | null; unread: number; children: React.ReactNode }) {
  const { t, locale } = useI18n();
  const pathname = usePathname();
  const search = useSearchParams();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [menu, setMenu] = useState(false);
  const [closed, setClosed] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setCollapsed(window.localStorage.getItem("ks-admin-nav") === "collapsed");
  }, []);
  useEffect(() => setOpen(false), [pathname, search]);

  function toggleCollapse() {
    setCollapsed((value) => {
      window.localStorage.setItem("ks-admin-nav", value ? "open" : "collapsed");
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

  const width = collapsed ? "lg:w-[84px]" : "lg:w-64";
  return (
    <div className="min-h-screen lg:flex">
      {open && <button type="button" className="fixed inset-0 z-30 bg-black/50 lg:hidden" aria-label={t("nav.menu")} onClick={() => setOpen(false)} />}
      <aside className={`fixed inset-y-0 left-0 z-40 w-72 overflow-y-auto border-r border-line bg-surface p-3 text-ink transition-transform duration-200 lg:static lg:translate-x-0 ${width} ${open ? "translate-x-0" : "-translate-x-full"}`}>
        <Link href="/admin" className="mb-3 flex items-center gap-2 px-2 py-2 font-semibold">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#14b8a6] text-sm text-[#04221c]">K</span>
          {!collapsed && <span>KhojSewa</span>}
        </Link>
        <nav className="grid gap-0.5">
          {items.map((item, index) => {
            const showGroup = item.group !== items[index - 1]?.group;
            const path = item.href.split("?")[0].split("#")[0];
            const query = item.href.includes("?") ? new URLSearchParams(item.href.split("?")[1]) : null;
            const active = !item.href.includes("#") && pathname === path && (query ? query.get("status") === search.get("status") || query.get("type") === search.get("type") : !search.get("status"));
            return (
              <div key={item.href}>
                {showGroup && !collapsed && (
                  <button type="button" className="mt-3 w-full px-2 pb-1 text-left text-[11px] font-semibold uppercase tracking-wide text-muted" onClick={() => setClosed((value) => ({ ...value, [item.group]: !value[item.group] }))}>
                    {item.group}
                  </button>
                )}
                {!closed[item.group] && (
                  <Link href={item.href} title={item.label} className={`flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm transition hover:bg-chip ${active ? "bg-secondary text-ink" : ""}`}>
                    <span className="flex min-w-0 items-center gap-2">{!collapsed && <NavIcon href={item.href} />}<span className="truncate">{collapsed ? item.label.slice(0, 1) : item.label}</span></span>
                    {!collapsed && typeof item.count === "number" && item.count > 0 ? <span className="rounded-full bg-brand px-2 py-0.5 text-xs text-on-brand">{item.count}</span> : null}
                  </Link>
                )}
              </div>
            );
          })}
        </nav>
        <Link href="/" className="mt-4 flex rounded-xl px-3 py-2 text-sm text-brand">{collapsed ? "⌂" : t("dash.visitHome")}</Link>
      </aside>
        <div className="min-w-0 flex-1 overflow-x-hidden">
        <header className="sticky top-0 z-20 flex items-center gap-2 border-b border-line bg-[color-mix(in_srgb,var(--bg)_88%,transparent)] px-3 py-3 backdrop-blur">
          <button type="button" className="grid h-10 w-10 place-items-center rounded-full border border-line lg:hidden" aria-label={t("nav.menu")} onClick={() => setOpen(true)}>☰</button>
          <button type="button" className="hidden h-10 w-10 place-items-center rounded-full border border-line lg:grid" aria-label={t("nav.menu")} onClick={toggleCollapse}>☰</button>
          <form action="/admin/search" className="min-w-0 flex-1">
            <input name="q" placeholder={t("admin.searchPh")} className="w-full rounded-full border border-line bg-surface px-4 py-2 text-sm" />
          </form>
          <button type="button" className="grid h-10 w-10 place-items-center rounded-full border border-line" aria-label={t("nav.theme")} onClick={toggleTheme}>◐</button>
          <div className="flex rounded-full border border-line p-0.5 text-xs font-semibold">
            <button type="button" className={`rounded-full px-2 py-1 ${locale === "en" ? "bg-brand text-on-brand" : ""}`} onClick={() => setLocale("en")}>EN</button>
            <button type="button" className={`rounded-full px-2 py-1 ${locale === "ne" ? "bg-brand text-on-brand" : ""}`} onClick={() => setLocale("ne")}>NP</button>
          </div>
          <Link href="/admin/notifications" className="relative grid h-10 w-10 place-items-center rounded-full border border-line" aria-label={t("admin.notifications")}>
            ✶
            {unread > 0 && <span className="absolute -right-1 -top-1 rounded-full bg-[#fb7185] px-1.5 text-[10px] text-white">{unread}</span>}
          </Link>
          <div className="relative">
            <button type="button" className="flex items-center gap-2 rounded-full border border-line px-2 py-1" onClick={() => setMenu((value) => !value)}>
              {avatarUrl?.startsWith("/uploads/") ? <img src={avatarUrl} alt="" className="h-8 w-8 rounded-full object-cover" /> : <span className="grid h-8 w-8 place-items-center rounded-full bg-brand text-xs text-on-brand">{name.slice(0, 1)}</span>}
              <span className="hidden text-left text-xs sm:block"><span className="block font-medium">{name}</span><span className="text-muted">{role}</span></span>
            </button>
            {menu && (
              <div className="absolute right-0 mt-2 w-44 rounded-2xl border border-line bg-surface p-2 text-sm shadow-xl">
                <Link className="block rounded-xl px-3 py-2 hover:bg-chip" href="/admin/settings">{t("admin.settings")}</Link>
                <Link className="block rounded-xl px-3 py-2 hover:bg-chip" href="/">{t("admin.viewSite")}</Link>
                <button type="button" className="block w-full rounded-xl px-3 py-2 text-left hover:bg-chip" onClick={async () => { await fetch("/api/auth/logout", { method: "POST" }); router.push("/"); router.refresh(); }}>{t("nav.logout")}</button>
              </div>
            )}
          </div>
        </header>
        <main className="px-3 py-4 sm:px-5 lg:px-6">{children}</main>
      </div>
    </div>
  );
}
