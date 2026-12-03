"use client";

import { useState } from "react";
import { CharHint } from "@/components/field-hints";
import { useI18n } from "@/components/providers";

export function InquiryForm({
  propertyId,
  name,
  email,
  phone,
}: {
  propertyId: string;
  name: string;
  email: string;
  phone: string;
}) {
  const { t } = useI18n();
  const [message, setMessage] = useState("");
  const [method, setMethod] = useState("MESSAGES");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState<{ reference: string; id: string } | null>(null);
  if (done) {
    return (
      <div className="rounded-2xl border border-line bg-surface p-3 text-sm">
        <p className="font-medium text-ok">{t("inquiry.sent")}</p>
        <p className="mt-1 text-muted">{t("inquiry.reference")}: {done.reference}</p>
        <a className="mt-2 inline-block text-link" href={`/dashboard/inquiries?id=${done.id}`}>{t("inquiry.open")}</a>
      </div>
    );
  }
  return (
    <form
      className="grid gap-2"
      onSubmit={async (event) => {
        event.preventDefault();
        if (pending) return;
        setPending(true);
        setError("");
        try {
          const response = await fetch("/api/inquiries", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ propertyId, message, name, email, phone, preferredContact: method }),
          });
          const body = await response.json();
          if (!response.ok) throw new Error(body.error || t("common.error"));
          setDone({ reference: body.reference, id: body.id });
        } catch (caught) {
          setError(caught instanceof Error ? caught.message : t("common.error"));
        } finally {
          setPending(false);
        }
      }}
    >
      <label className="grid gap-1 text-xs text-muted">{t("auth.name")}<input readOnly value={name} className="rounded-xl border border-line bg-bg px-3 py-2 text-sm text-ink" /></label>
      <label className="grid gap-1 text-xs text-muted">{t("auth.email")}<input readOnly value={email} className="rounded-xl border border-line bg-bg px-3 py-2 text-sm text-ink" /></label>
      <label className="grid gap-1 text-xs text-muted">{t("auth.phone")}<input readOnly value={phone} className="rounded-xl border border-line bg-bg px-3 py-2 text-sm text-ink" /></label>
      <label className="grid gap-1 text-xs text-muted">
        {t("inquiry.method")}
        <select value={method} onChange={(event) => setMethod(event.target.value)} className="rounded-xl border border-line bg-bg px-3 py-2 text-sm text-ink">
          <option value="MESSAGES">{t("inquiry.method.messages")}</option>
          <option value="PHONE">{t("inquiry.method.phone")}</option>
          <option value="EMAIL">{t("inquiry.method.email")}</option>
          <option value="WHATSAPP">{t("inquiry.method.whatsapp")}</option>
        </select>
      </label>
      <textarea required minLength={5} maxLength={2000} value={message} onChange={(event) => setMessage(event.target.value)} placeholder={t("property.inquiryPh")} className="min-h-24 rounded-2xl border border-line bg-bg px-3 py-2 text-sm" />
      <CharHint min={5} max={2000} />
      {error && <p className="text-sm text-danger">{error}</p>}
      <button className="justify-self-start rounded-full bg-button px-4 py-2 text-sm font-semibold text-button-text disabled:opacity-60" type="submit" disabled={pending}>{pending ? t("common.loading") : t("cta.inquire")}</button>
    </form>
  );
}
