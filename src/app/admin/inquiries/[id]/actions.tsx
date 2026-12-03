"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useI18n } from "@/components/providers";

export function AdminInquiryActions({ id }: { id: string }) {
  const { t } = useI18n();
  const router = useRouter();
  const [pending, setPending] = useState("");
  async function run(action: "close" | "reopen" | "flag") {
    setPending(action);
    await fetch(`/api/admin/inquiries/${id}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action }) });
    setPending("");
    router.refresh();
  }
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      <button type="button" className="rounded-full border border-line px-3 py-1 text-sm" disabled={Boolean(pending)} onClick={() => run("flag")}>{t("inquiry.flag")}</button>
      <button type="button" className="rounded-full border border-line px-3 py-1 text-sm" disabled={Boolean(pending)} onClick={() => run("close")}>{t("inquiry.close")}</button>
      <button type="button" className="rounded-full border border-line px-3 py-1 text-sm" disabled={Boolean(pending)} onClick={() => run("reopen")}>{t("inquiry.reopen")}</button>
    </div>
  );
}
