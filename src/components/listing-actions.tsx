"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CharHint } from "@/components/field-hints";
import { useI18n } from "@/components/providers";
import { apiSend } from "@/components/api";

export function FavoriteButton({ propertyId, saved, signedIn = false, compact = false, tone = "card" }: { propertyId: string; saved: boolean; signedIn?: boolean; compact?: boolean; tone?: "card" | "glass" }) {
  const { t } = useI18n();
  const router = useRouter();
  const [on, setOn] = useState(saved);
  const [pending, setPending] = useState(false);
  const lock = useRef(false);
  useEffect(() => setOn(saved), [saved]);
  const label = on ? t("fav.remove") : t("fav.save");

  function askToSignIn() {
    const nextPath = `${window.location.pathname}${window.location.search}`;
    const search = new URLSearchParams({ next: nextPath, propertyId });
    router.push(`/login?${search.toString()}`);
  }

  return (
    <button
      type="button"
      aria-pressed={on}
      aria-busy={pending}
      aria-label={label}
      title={label}
      className={compact
        ? tone === "glass"
          ? "grid h-10 w-10 place-items-center rounded-xl border border-line bg-surface text-[#e11d48]"
          : "grid h-10 w-10 place-items-center rounded-full border border-white/80 bg-white text-[#e11d48] shadow-md"
        : `inline-flex items-center gap-2 rounded-full border bg-surface px-4 py-2 text-sm text-[#e11d48] ${on ? "border-[#e11d48]" : "border-line"}`}
      onClick={async (event) => {
        event.preventDefault();
        event.stopPropagation();
        if (lock.current) return;
        if (!signedIn) {
          askToSignIn();
          return;
        }
        lock.current = true;
        setPending(true);
        const next = !on;
        setOn(next);
        try {
          const response = await fetch("/api/favorites", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ propertyId }),
          });
          if (response.status === 401) {
            setOn(saved);
            askToSignIn();
            return;
          }
          const result = await response.json().catch(() => ({}));
          if (!response.ok) {
            setOn(saved);
            return;
          }
          setOn(Boolean(result.saved));
          router.refresh();
        } catch {
          setOn(saved);
        } finally {
          lock.current = false;
          setPending(false);
        }
      }}
    >
      <span className="relative grid place-items-center">
        <Heart filled={on} />
        {pending && <span className="absolute -right-1.5 -top-1.5 h-2.5 w-2.5 animate-spin rounded-full border-2 border-[#e11d48] border-t-transparent" />}
      </span>
      {!compact && <span>{pending ? t("common.loading") : label}</span>}
    </button>
  );
}

function Heart({ filled }: { filled: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
      <path
        d="M12 20s-7-4.4-7-9a4 4 0 0 1 7-2 4 4 0 0 1 7 2c0 4.6-7 9-7 9z"
        fill={filled ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ShareButton({ path }: { path: string }) {
  const { t } = useI18n();
  const [note, setNote] = useState("");
  return (
    <button
      type="button"
      className="rounded-full border border-line px-4 py-2 text-sm"
      onClick={async () => {
        const url = `${window.location.origin}${path}`;
        if (navigator.share) {
          try {
            await navigator.share({ url });
            return;
          } catch (error) {
            if (error instanceof DOMException && error.name === "AbortError") return;
          }
        }
        try {
          await navigator.clipboard.writeText(url);
          setNote(t("share.copied"));
        } catch {
          setNote("");
        }
      }}
    >
      {note || t("cta.share")}
    </button>
  );
}

export function InquiryBox({ propertyId }: { propertyId: string }) {
  const { t } = useI18n();
  const [message, setMessage] = useState("");
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  if (done) return <p className="text-sm text-ok">{t("property.sent")}</p>;
  return (
    <form
      className="grid gap-2"
      onSubmit={async (event) => {
        event.preventDefault();
        setError("");
        try {
          await apiSend("/api/inquiries", "POST", { propertyId, message }, t);
          setDone(true);
        } catch (caught) {
          setError(caught instanceof Error ? caught.message : t("common.error"));
        }
      }}
    >
      <textarea required minLength={5} maxLength={2000} value={message} onChange={(event) => setMessage(event.target.value)} placeholder={t("property.inquiryPh")} className="min-h-24 rounded-2xl border border-line bg-bg px-3 py-2" />
      <CharHint min={5} max={2000} />
      {error && <p className="text-sm text-danger">{error}</p>}
      <button className="justify-self-start rounded-full bg-brand px-4 py-2 text-sm text-on-brand" type="submit">{t("cta.inquire")}</button>
    </form>
  );
}

export function ReportBox({ targetType, targetId }: { targetType: string; targetId: string }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  if (done) return <p className="text-sm text-ok">{t("property.reported")}</p>;
  if (!open) return <button type="button" className="text-sm text-muted underline" onClick={() => setOpen(true)}>{t("cta.report")}</button>;
  return (
    <form
      className="grid gap-2"
      onSubmit={async (event) => {
        event.preventDefault();
        try {
          await apiSend("/api/reports", "POST", { targetType, targetId, reason }, t);
          setDone(true);
        } catch (caught) {
          setError(caught instanceof Error ? caught.message : t("common.error"));
        }
      }}
    >
      <textarea required minLength={5} maxLength={160} value={reason} onChange={(event) => setReason(event.target.value)} placeholder={t("property.reportPh")} className="min-h-20 rounded-2xl border border-line bg-bg px-3 py-2" />
      <CharHint min={5} max={160} />
      {error && <p className="text-sm text-danger">{error}</p>}
      <button className="justify-self-start rounded-full border border-line px-4 py-2 text-sm" type="submit">{t("cta.report")}</button>
    </form>
  );
}

export function DeleteListingButton({ endpoint, redirectTo }: { endpoint: string; redirectTo?: string }) {
  const { t } = useI18n();
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  return (
    <span className="inline-flex flex-col">
      <button
        type="button"
        disabled={pending}
        className="text-sm text-danger disabled:opacity-60"
        onClick={async () => {
          if (!window.confirm(t("common.confirmDelete"))) return;
          setPending(true);
          setError("");
          try {
            await apiSend(endpoint, "DELETE", undefined, t);
            if (redirectTo) router.push(redirectTo);
            router.refresh();
          } catch (caught) {
            setError(caught instanceof Error ? caught.message : t("common.error"));
            setPending(false);
          }
        }}
      >
        {t("common.delete")}
      </button>
      {error && <span className="text-xs text-danger">{error}</span>}
    </span>
  );
}

export function LogoutButton() {
  const { t } = useI18n();
  const router = useRouter();
  return (
    <button
      type="button"
      className="rounded-full border border-line px-4 py-2 text-sm"
      onClick={async () => {
        await fetch("/api/auth/logout", { method: "POST" });
        router.push("/");
        router.refresh();
      }}
    >
      {t("nav.logout")}
    </button>
  );
}
