"use client";

import { useRouter } from "next/navigation";
import { useI18n } from "@/components/providers";

export function MarkRead({ id }: { id?: string }) {
  const { t } = useI18n();
  const router = useRouter();
  return (
    <button
      type="button"
      className="text-sm text-brand"
      onClick={async () => {
        await fetch("/api/notifications", {
          method: "POST",
          headers: id ? { "Content-Type": "application/json" } : undefined,
          body: id ? JSON.stringify({ id }) : undefined,
        });
        router.refresh();
      }}
    >
      {id ? t("dash.markOne") : t("common.markRead")}
    </button>
  );
}
