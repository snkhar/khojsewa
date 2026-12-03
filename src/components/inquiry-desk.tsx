"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useI18n } from "@/components/providers";

export function InquiryLive({ id }: { id: string }) {
  const router = useRouter();
  useEffect(() => {
    let stop = false;
    fetch(`/api/inquiries/${id}/read`, { method: "POST" }).then(() => {
      if (!stop) router.refresh();
    }).catch(() => undefined);
    const timer = window.setInterval(() => router.refresh(), 8000);
    return () => {
      stop = true;
      window.clearInterval(timer);
    };
  }, [id, router]);
  return null;
}

export function InquiryComposer({ id, closed }: { id: string; closed: boolean }) {
  const { t } = useI18n();
  const router = useRouter();
  const [text, setText] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  async function send() {
    const message = text.trim();
    if (!message || pending || closed) return;
    setPending(true);
    setError("");
    try {
      const response = await fetch(`/api/inquiries/${id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || t("common.error"));
      setText("");
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t("common.error"));
    } finally {
      setPending(false);
    }
  }
  return (
    <form
      className="border-t border-line p-3"
      onSubmit={(event) => {
        event.preventDefault();
        void send();
      }}
    >
      <div className="flex items-end gap-2">
        <textarea
          value={text}
          maxLength={2000}
          disabled={closed || pending}
          placeholder={closed ? t("inquiry.closedHint") : t("inquiry.compose")}
          className="min-h-12 flex-1 resize-y rounded-2xl border border-line bg-bg px-3 py-2 text-sm"
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              void send();
            }
          }}
        />
        <button type="submit" disabled={closed || pending || !text.trim()} className="rounded-xl bg-button px-4 py-2 text-sm font-semibold text-button-text disabled:opacity-50">{t("inquiry.send")}</button>
      </div>
      <p className="mt-1 text-xs text-muted">{text.length}/2000</p>
      {error && <p className="mt-1 text-sm text-danger">{error}</p>}
    </form>
  );
}

export function InquiryStatusButton({ id, status }: { id: string; status: string }) {
  const { t } = useI18n();
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const next = status === "CLOSED" ? "IN_PROGRESS" : "CLOSED";
  return (
    <button
      type="button"
      disabled={pending}
      className="rounded-full border border-line px-3 py-1 text-xs"
      onClick={async () => {
        setPending(true);
        await fetch(`/api/inquiries/${id}/status`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: next }) });
        setPending(false);
        router.refresh();
      }}
    >
      {status === "CLOSED" ? t("inquiry.reopen") : t("inquiry.close")}
    </button>
  );
}
