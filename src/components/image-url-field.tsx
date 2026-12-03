"use client";

import { useEffect, useRef, useState } from "react";
import { ImageSizeHint } from "@/components/field-hints";
import { useI18n } from "@/components/providers";

const input = "w-full rounded-2xl border border-line bg-bg px-3 py-2 text-sm";

export function isImageSettingKey(key: string) {
  return /(?:^|_)(?:image|logo|favicon|icon|photo)$/.test(key);
}

export function ImageUrlField({ label, name, value, onChange, placeholder, size }: { label: string; name?: string; value: string; onChange: (value: string) => void; placeholder?: string; size?: string }) {
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [broken, setBroken] = useState(false);
  const hydrated = useRef(false);
  const preview = value.trim();
  useEffect(() => {
    hydrated.current = true;
  }, []);

  async function upload(file: File) {
    const form = new FormData();
    form.set("file", file);
    setBusy(true);
    setError("");
    const response = await fetch("/api/admin/media", { method: "POST", body: form });
    const body = await response.json().catch(() => ({}));
    setBusy(false);
    if (!response.ok || typeof body.url !== "string") {
      setError(typeof body.error === "string" ? body.error : t("admin.uploadFailed"));
      return;
    }
    setBroken(false);
    onChange(body.url);
  }

  return (
    <div className="grid gap-2">
      <span className="text-sm">{label}</span>
      <div className="flex items-start gap-3">
        <span className="grid h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-line bg-bg">
          {preview && !broken ? (
            <img src={preview} alt="" className="h-full w-full object-cover" onError={() => { if (hydrated.current) setBroken(true); }} />
          ) : (
            <span className="grid h-full w-full place-items-center px-1 text-center text-[10px] leading-tight text-muted">{t("admin.noPhoto")}</span>
          )}
        </span>
        <div className="grid min-w-0 flex-1 gap-2">
          <input name={name} className={input} value={value} placeholder={placeholder || "/uploads/… or https://"} onChange={(event) => { setBroken(false); onChange(event.target.value); }} />
          <label className="justify-self-start rounded-full border border-line px-3 py-1.5 text-sm">
            {busy ? t("common.loading") : t("admin.uploadImage")}
            <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="hidden" disabled={busy} onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ""; if (file) void upload(file); }} />
          </label>
          {size ? <ImageSizeHint size={size} /> : null}
        </div>
      </div>
      {error && <p className="text-xs text-danger">{error}</p>}
    </div>
  );
}
