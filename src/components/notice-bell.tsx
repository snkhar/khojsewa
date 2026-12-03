"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useI18n } from "@/components/providers";

type Item = { id: string; title: string; body: string; link: string | null; readAt: string | null; createdAt: string };

export function NoticeBell({ href }: { href: string }) {
  const { t, locale } = useI18n();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const [items, setItems] = useState<Item[]>([]);

  useEffect(() => {
    let stop = false;
    fetch(`/api/notifications?limit=6&locale=${locale}`).then((response) => response.json()).then((body) => {
      if (stop || !body.items) return;
      setItems(body.items);
      setUnread(Number(body.unread) || 0);
    }).catch(() => undefined);
    return () => { stop = true; };
  }, [locale]);

  function openBell() {
    const next = !open;
    setOpen(next);
    if (!next) return;
    const ids = items.filter((item) => !item.readAt).map((item) => item.id);
    if (!ids.length) return;
    void fetch("/api/notifications", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ids }) }).then(() => router.refresh());
    setItems((current) => current.map((item) => ids.includes(item.id) ? { ...item, readAt: new Date().toISOString() } : item));
    setUnread((count) => Math.max(0, count - ids.length));
  }

  return (
    <div className="relative">
      <button type="button" className="relative grid h-9 w-9 place-items-center rounded-full border border-line" aria-label={t("dash.notifications")} onClick={openBell}>
        <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true"><path fill="currentColor" d="M12 22a2.5 2.5 0 0 0 2.4-2h-4.8A2.5 2.5 0 0 0 12 22zm7-6V11a7 7 0 0 0-5-6.7V3a2 2 0 1 0-4 0v1.3A7 7 0 0 0 5 11v5l-2 2v1h18v-1l-2-2z" /></svg>
        {unread > 0 && <span className="absolute -right-1 -top-1 min-w-4 rounded-full bg-button px-1 text-center text-[10px] text-button-text">{unread}</span>}
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-2 w-[min(22rem,calc(100vw-1.5rem))] rounded-2xl border border-line bg-card p-2 shadow-lg">
          {items.map((item) => (
            <Link key={item.id} href={item.link || href} className="block rounded-xl px-3 py-2 hover:bg-chip" onClick={() => setOpen(false)}>
              <p className={`text-sm ${item.readAt ? "text-muted" : "font-semibold"}`}>{item.title}</p>
              <p className="truncate text-xs text-muted">{item.body}</p>
              <p className="text-[11px] text-muted">{item.readAt ? t("notice.read") : t("notice.unread")}</p>
            </Link>
          ))}
          {!items.length && <p className="px-3 py-4 text-sm text-muted">{t("notice.empty")}</p>}
          <Link href={href} className="block px-3 py-2 text-sm text-link" onClick={() => setOpen(false)}>{t("dash.notifications")}</Link>
        </div>
      )}
    </div>
  );
}
