"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useI18n } from "@/components/providers";

export function MarkSeen({ ids }: { ids: string[] }) {
  const router = useRouter();
  const key = ids.join(",");
  useEffect(() => {
    if (!key) return;
    fetch("/api/notifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids: key.split(",") }),
    }).then(() => router.refresh()).catch(() => undefined);
  }, [key, router]);
  return null;
}

export function NoticeTools() {
  const { t } = useI18n();
  const router = useRouter();
  const [pending, setPending] = useState("");

  async function run(method: "POST" | "DELETE", body?: Record<string, string>) {
    setPending(method + (body?.scope || ""));
    await fetch("/api/notifications", {
      method,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    setPending("");
    router.refresh();
  }

  return (
    <div className="flex flex-wrap gap-3 text-sm">
      <button type="button" className="text-brand" disabled={Boolean(pending)} onClick={() => void run("POST")}>{t("common.markRead")}</button>
      <button type="button" className="text-muted" disabled={Boolean(pending)} onClick={() => void run("DELETE", { scope: "read" })}>{t("notice.clearRead")}</button>
      <button type="button" className="text-muted" disabled={Boolean(pending)} onClick={() => void run("DELETE", { scope: "old" })}>{t("notice.clearOld")}</button>
    </div>
  );
}

export function DismissNotice({ id }: { id: string }) {
  const { t } = useI18n();
  const router = useRouter();
  return (
    <button type="button" className="text-sm text-muted" onClick={async () => {
      await fetch("/api/notifications", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
      router.refresh();
    }}>{t("notice.dismiss")}</button>
  );
}
