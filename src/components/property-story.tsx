"use client";

import { useEffect, useState } from "react";
import { InquiryForm } from "@/components/inquiry-form";

function ShareIcon({ kind }: { kind: "facebook" | "x" | "linkedin" | "whatsapp" | "link" }) {
  const common = { viewBox: "0 0 24 24", className: "h-4 w-4", "aria-hidden": true as const, fill: "currentColor" };
  if (kind === "facebook") return <svg {...common}><path d="M14 9h3V6h-3c-2.2 0-4 1.8-4 4v2H8v3h2v7h3v-7h2.6l.4-3H13v-2c0-.6.4-1 1-1z" /></svg>;
  if (kind === "x") return <svg {...common}><path d="M17.5 4h2.3l-5 5.8L21 20h-4.6l-3.6-4.7L8.6 20H6.3l5.4-6.2L3.8 4h4.7l3.2 4.3L17.5 4zm-.8 14.4h1.3L7.4 5.5H6L16.7 18.4z" /></svg>;
  if (kind === "linkedin") return <svg {...common}><path d="M6.5 9H4V20h2.5V9zM5.2 4A1.6 1.6 0 1 0 5.2 7.2 1.6 1.6 0 0 0 5.2 4zM20 20h-2.5v-5.6c0-1.6-.6-2.6-2-2.6a2.1 2.1 0 0 0-2 1.4c-.1.3-.1.7-.1 1.1V20H11V9h2.4v1.5A3.4 3.4 0 0 1 16.5 9c2.4 0 3.5 1.6 3.5 4.6V20z" /></svg>;
  if (kind === "whatsapp") return <svg {...common}><path d="M12 4a8 8 0 0 0-6.9 12L4 20l4.1-1.1A8 8 0 1 0 12 4zm4.6 11.3c-.2.6-1.1 1-1.6 1.1-.4 0-.9.2-3-.6-2.5-1-4.1-3.6-4.2-3.8-.2-.2-1.2-1.6-1.2-3s.7-2.1 1-2.4c.2-.2.5-.3.8-.3h.6c.2 0 .4 0 .6.5.2.6.7 2 .8 2.1.1.2.1.4 0 .6-.1.2-.2.4-.4.6l-.3.4c-.1.2-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.4 2.4 1.5.3.1.5.1.6-.1l.8-1c.2-.2.4-.2.6-.1.3.1 1.6.8 1.9.9.2.1.4.2.5.3.1.3 0 .8-.2 1.2z" /></svg>;
  return <svg {...common}><path d="M10.6 13.4a3.5 3.5 0 0 0 4.9 0l2.1-2.1a3.5 3.5 0 0 0-4.9-4.9l-1.2 1.2 1.4 1.4.5-.5a1.5 1.5 0 0 1 2.1 2.1l-2.1 2.1a1.5 1.5 0 0 1-2.1 0l-.7-.7-1.4 1.4.7.7zM13.4 10.6a3.5 3.5 0 0 0-4.9 0L6.4 12.7a3.5 3.5 0 0 0 4.9 4.9l1.2-1.2-1.4-1.4-.5.5a1.5 1.5 0 0 1-2.1-2.1l2.1-2.1a1.5 1.5 0 0 1 2.1 0l.7.7 1.4-1.4-.7-.7z" /></svg>;
}

export function DetailTabs({ items }: { items: { id: string; label: string }[] }) {
  const [active, setActive] = useState(items[0]?.id || "");
  return (
    <nav className="ks-tabs">
      {items.map((item) => (
        <a key={item.id} href={`#${item.id}`} className={active === item.id ? "is-on" : ""} onClick={() => setActive(item.id)}>{item.label}</a>
      ))}
    </nav>
  );
}

export function PropertyShareLinks({ path, label, copiedLabel }: { path: string; label: string; copiedLabel: string }) {
  const [note, setNote] = useState("");
  function url() {
    return `${window.location.origin}${path}`;
  }
  function open(href: string) {
    window.open(href, "_blank", "noopener,noreferrer");
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(url());
      setNote(copiedLabel);
    } catch {
      setNote("");
    }
  }
  function encoded() {
    return encodeURIComponent(url());
  }
  return (
    <div>
      <p className="text-sm text-muted">{label}</p>
      <div className="mt-2 flex gap-2">
        <button type="button" aria-label="Facebook" className="grid h-9 w-9 place-items-center rounded-full border border-line bg-surface text-ink" onClick={() => open(`https://www.facebook.com/sharer/sharer.php?u=${encoded()}`)}><ShareIcon kind="facebook" /></button>
        <button type="button" aria-label="X" className="grid h-9 w-9 place-items-center rounded-full border border-line bg-surface text-ink" onClick={() => open(`https://twitter.com/intent/tweet?url=${encoded()}`)}><ShareIcon kind="x" /></button>
        <button type="button" aria-label="LinkedIn" className="grid h-9 w-9 place-items-center rounded-full border border-line bg-surface text-ink" onClick={() => open(`https://www.linkedin.com/sharing/share-offsite/?url=${encoded()}`)}><ShareIcon kind="linkedin" /></button>
        <button type="button" aria-label="WhatsApp" className="grid h-9 w-9 place-items-center rounded-full border border-line bg-surface text-ink" onClick={() => open(`https://wa.me/?text=${encoded()}`)}><ShareIcon kind="whatsapp" /></button>
        <button type="button" aria-label={copiedLabel} className="grid h-9 w-9 place-items-center rounded-full border border-line bg-surface text-ink" onClick={copy}><ShareIcon kind="link" /></button>
      </div>
      {note && <p className="mt-2 text-xs text-link">{note}</p>}
    </div>
  );
}

export function OwnerActions({
  live, phone, whatsapp, ownerName, signedIn, canContact, loginHref, contactLabel, inquireLabel, propertyId, profile,
}: {
  live: boolean; phone: string | null; whatsapp: string | null; ownerName: string | null; signedIn: boolean; canContact: boolean; loginHref: string; contactLabel: string; inquireLabel: string; propertyId: string;
  profile?: { name: string; email: string; phone: string };
}) {
  const [open, setOpen] = useState(false);
  if (!live) return null;
  return (
    <div className="mt-4 grid gap-2">
      {phone ? <a className="ks-cta" href={`tel:${phone}`}>{contactLabel}</a> : signedIn && canContact ? <button type="button" className="ks-cta" onClick={() => setOpen(true)}>{contactLabel}</button> : <a className="ks-cta" href={loginHref}>{contactLabel}</a>}
      {canContact && <button type="button" className="ks-ghost" onClick={() => setOpen(true)}>{inquireLabel}</button>}
      {phone && <p className="text-sm">{ownerName}<br /><a className="text-link" href={`tel:${phone}`}>{phone}</a>{whatsapp ? <a className="mt-1 block text-link" href={`https://wa.me/${whatsapp.replace(/\D/g, "")}`}>WhatsApp</a> : null}</p>}
      {canContact && profile && <div id="inquiry">{open && <InquiryForm propertyId={propertyId} name={profile.name} email={profile.email} phone={profile.phone} />}</div>}
    </div>
  );
}

export function PropertyDescription({ text, more, less }: { text: string; more: string; less: string }) {
  const [open, setOpen] = useState(false);
  const long = text.length > 420;
  return (
    <div>
      <p className={`max-w-3xl whitespace-pre-wrap leading-8 ${long && !open ? "line-clamp-6" : ""}`}>{text}</p>
      {long && <button type="button" className="mt-3 text-sm font-medium text-brand" onClick={() => setOpen((value) => !value)}>{open ? less : more}</button>}
    </div>
  );
}

type RecentItem = { slug: string; title: string; price: string; place: string; cover: string | null; href: string };

export function RecentProperties({ current, heading, viewLabel }: { current: RecentItem; heading: string; viewLabel: string }) {
  const [items, setItems] = useState<RecentItem[]>([]);
  useEffect(() => {
    const key = "ks-recent-properties";
    let saved: RecentItem[] = [];
    try {
      const parsed = JSON.parse(window.localStorage.getItem(key) || "[]");
      if (Array.isArray(parsed)) saved = parsed.filter((item) => item && typeof item.slug === "string" && typeof item.href === "string");
    } catch {
      saved = [];
    }
    setItems(saved.filter((item) => item.slug !== current.slug).slice(0, 4));
    const next = [current, ...saved.filter((item) => item.slug !== current.slug)].slice(0, 6);
    window.localStorage.setItem(key, JSON.stringify(next));
  }, [current.slug, current.title, current.price, current.place, current.cover, current.href]);
  if (!items.length) return null;
  return (
    <section>
      <h2 className="text-xl font-semibold">{heading}</h2>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((item) => (
          <a key={item.slug} href={item.href} className="overflow-hidden rounded-3xl border border-line bg-surface">
            {item.cover ? <img src={item.cover} alt="" className="aspect-[16/10] w-full object-cover" /> : <div className="aspect-[16/10] bg-[#10211f]" />}
            <div className="p-3">
              <p className="line-clamp-2 font-medium">{item.title}</p>
              {item.place && <p className="mt-1 text-sm text-muted">{item.place}</p>}
              <p className="mt-1 text-sm font-semibold text-brand">{item.price}</p>
              <p className="mt-2 text-sm text-brand">{viewLabel}</p>
            </div>
          </a>
        ))}
      </div>
    </section>
  );
}
