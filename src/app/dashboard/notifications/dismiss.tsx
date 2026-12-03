"use client";

import { useRouter } from "next/navigation";
import { useI18n } from "@/components/providers";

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
