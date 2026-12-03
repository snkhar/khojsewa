"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ImageSizeHint } from "@/components/field-hints";
import { useI18n } from "@/components/providers";
import { apiSend } from "@/components/api";
import { initials } from "@/lib/format";

export function UserAvatar({ name, url, size = 48 }: { name: string; url?: string | null; size?: number }) {
  const safe = url && url.startsWith("/uploads/") ? url : null;
  return (
    <span className="grid shrink-0 place-items-center overflow-hidden rounded-full border border-line bg-chip text-xs font-semibold text-ink" style={{ width: size, height: size }}>
      {safe ? <img src={safe} alt={name} className="h-full w-full object-cover" /> : initials(name)}
    </span>
  );
}

export function AvatarEditor({ name, avatarUrl }: { name: string; avatarUrl?: string | null }) {
  const { t } = useI18n();
  const router = useRouter();
  const [url, setUrl] = useState(avatarUrl ?? null);
  useEffect(() => setUrl(avatarUrl ?? null), [avatarUrl]);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function remove() {
    setPending(true);
    setError("");
    try {
      await apiSend("/api/account/avatar", "DELETE", undefined, t);
      setUrl(null);
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t("common.error"));
    } finally {
      setPending(false);
    }
  }

  async function onChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setPending(true);
    setError("");
    const body = new FormData();
    body.set("file", file);
    try {
      const result = await apiSend("/api/account/avatar", "POST", body, t) as { avatarUrl?: string };
      setUrl(result.avatarUrl ?? null);
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t("common.error"));
    } finally {
      setPending(false);
    }
  }

  return (
    <div id="photo" className="flex items-center gap-3">
      <UserAvatar name={name} url={url} size={64} />
      <div className="min-w-0">
        <p className="truncate text-sm font-medium">{name}</p>
        <div className="mt-1 flex flex-wrap gap-2">
          <label className="inline-flex cursor-pointer rounded-full border border-line px-3 py-1.5 text-xs">
            {pending ? t("common.loading") : t("account.changePhoto")}
            <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={pending} onChange={onChange} />
          </label>
          {url?.startsWith("/uploads/") && (
            <button type="button" className="rounded-full border border-line px-3 py-1.5 text-xs" disabled={pending} onClick={() => void remove()}>{t("account.removePhoto")}</button>
          )}
        </div>
        <p className="mt-1 text-xs text-muted">{t("account.photoHint")}</p>
        <ImageSizeHint size="400×400" />
        {error && <p className="mt-1 text-xs text-danger">{error}</p>}
      </div>
    </div>
  );
}
