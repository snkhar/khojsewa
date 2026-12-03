"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useI18n } from "@/components/providers";
import { apiSend } from "@/components/api";

export function ReviewActions({ endpoint, featured = false }: { endpoint: string; featured?: boolean }) {
  const { t } = useI18n();
  const router = useRouter();
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function act(action: string) {
    setPending(true);
    setError("");
    try {
      await apiSend(endpoint, "POST", { action, reason }, t);
      setReason("");
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t("common.error"));
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={pending} className="rounded-full bg-brand px-3 py-1.5 text-sm text-on-brand" onClick={() => act("approve")}>{t("admin.approve")}</button>
        <button type="button" disabled={pending} className="rounded-full border border-line px-3 py-1.5 text-sm" onClick={() => act("reject")}>{t("admin.reject")}</button>
        <button type="button" disabled={pending} className="rounded-full border border-line px-3 py-1.5 text-sm" onClick={() => act("request_info")}>{t("admin.requestInfo")}</button>
        <button type="button" disabled={pending} className="rounded-full border border-line px-3 py-1.5 text-sm" onClick={() => act("suspend")}>{t("admin.suspend")}</button>
        <button type="button" disabled={pending} className="rounded-full border border-line px-3 py-1.5 text-sm" onClick={() => act("restore")}>{t("admin.restore")}</button>
        <button type="button" disabled={pending} className="rounded-full border border-line px-3 py-1.5 text-sm" onClick={() => act("expire")}>{t("admin.expire")}</button>
        {featured && <button type="button" disabled={pending} className="rounded-full border border-line px-3 py-1.5 text-sm" onClick={() => act("feature")}>{t("admin.feature")}</button>}
        {featured && <button type="button" disabled={pending} className="rounded-full border border-line px-3 py-1.5 text-sm" onClick={() => act("unfeature")}>{t("admin.unfeature")}</button>}
      </div>
      <textarea value={reason} onChange={(event) => setReason(event.target.value)} placeholder={t("admin.reasonPh")} className="min-h-16 rounded-2xl border border-line bg-bg px-3 py-2 text-sm" />
      {error && <p className="text-xs text-danger">{error}</p>}
    </div>
  );
}
