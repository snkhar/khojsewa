"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { AvatarEditor } from "@/components/user-avatar";
import { LogoutButton } from "@/components/listing-actions";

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

export function DashboardMobileNav({ title, items, home, menuLabel }: { title: string; items: { href: string; label: string; count?: number }[]; home?: { href: string; label: string }; menuLabel: string }) {
  const pathname = usePathname();
  const search = useSearchParams();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname, search]);
  return (
    <div className="sticky top-0 z-30 border-b border-line bg-surface lg:hidden">
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3">
        <Link href={home?.href || "/"} className="flex min-w-0 items-center gap-2 font-semibold text-ink">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand text-xs text-on-brand" aria-hidden="true">{title.slice(0, 1)}</span>
          <span className="truncate">{title}</span>
        </Link>
        <button type="button" className="ml-auto grid h-10 w-10 place-items-center rounded-full border border-line text-ink" aria-label={menuLabel} aria-expanded={open} onClick={() => setOpen((value) => !value)}>
          <MenuIcon open={open} />
        </button>
      </div>
      {open && (
        <nav className="mx-auto grid max-w-7xl gap-0.5 px-3 pb-3">
          {home && <Link href={home.href} className="rounded-xl px-3 py-2 text-sm font-medium text-ink">{home.label}</Link>}
          {items.map((item) => {
            const active = pathname === item.href.split("?")[0];
            return (
              <Link key={item.href} href={item.href} className={`flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm ${active ? "bg-chip font-medium text-ink" : "text-ink"}`}>
                <span className="truncate">{item.label}</span>
                {typeof item.count === "number" ? <span className="rounded-full bg-brand px-2 py-0.5 text-xs text-on-brand">{item.count}</span> : null}
              </Link>
            );
          })}
          <div className="px-1 pt-2"><LogoutButton /></div>
        </nav>
      )}
    </div>
  );
}

export function SideNav({ title, items, home, profile }: { title: string; items: { href: string; label: string; count?: number; group?: string }[]; home?: { href: string; label: string }; profile?: { name: string; avatarUrl: string | null } }) {
  const pathname = usePathname();
  const search = useSearchParams();
  const [hash, setHash] = useState("");
  useEffect(() => {
    const read = () => setHash(window.location.hash);
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, [pathname, search]);
  return (
    <aside className="h-fit rounded-2xl border border-line bg-surface p-2 shadow-[var(--shadow)] lg:sticky lg:top-4">
      {home ? (
        <div className="border-b border-line px-1 pb-2">
          <Link href={home.href} className="flex items-center gap-2 rounded-xl px-2 py-2 text-sm font-semibold text-ink">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand text-xs text-on-brand" aria-hidden="true">{title.slice(0, 1)}</span>
            <span>{title}</span>
          </Link>
          <Link href={home.href} className="mt-1 flex rounded-xl bg-chip px-3 py-2 text-sm font-medium text-ink">{home.label}</Link>
        </div>
      ) : (
        <p className="px-3 py-2 text-sm font-semibold">{title}</p>
      )}
      {profile && (
        <div className="border-b border-line px-2 py-3">
          <AvatarEditor name={profile.name} avatarUrl={profile.avatarUrl} />
        </div>
      )}
      <nav className="grid gap-0.5">
        {items.map((item, index) => {
          const [path, query] = item.href.split("#")[0].split("?");
          const hrefHash = item.href.includes("#") ? `#${item.href.split("#")[1]}` : "";
          const active = pathname === path && (query ? new URLSearchParams(query).get("status") === search.get("status") : !search.get("status")) && (hrefHash ? hash === hrefHash : hash === "");
          const showGroup = Boolean(item.group) && item.group !== items[index - 1]?.group;
          return (
            <div key={item.href}>
              {showGroup && <p className="px-3 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-wide text-muted">{item.group}</p>}
              <Link href={item.href} onClick={() => setHash(hrefHash)} className={`flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm ${active ? "bg-chip font-medium text-ink" : "text-muted hover:bg-chip/60 hover:text-ink"}`}>
                <span className="truncate">{item.label}</span>
                {typeof item.count === "number" ? <span className="rounded-full bg-brand px-2 py-0.5 text-xs text-on-brand">{item.count}</span> : null}
              </Link>
            </div>
          );
        })}
      </nav>
    </aside>
  );
}
